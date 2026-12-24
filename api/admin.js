// POST /api/admin {action, token?, ...}
//   status                       -> { store, files, claimed }
//   setup {password, setupSecret, remember?} -> sets the session cookie  (only while no password exists, and only with ADMIN_SETUP_SECRET)
//   login {password, remember?}  -> sets the session cookie (HttpOnly, Secure, SameSite=Strict; 7 days, or 12 hours without remember)
//   logout                       -> clears it
//   with a session:
//   password {password, next}    -> renews the cookie   (change it; every other session ends)
//   programs                     -> { programs }
//   program.save {program}       -> { program }
//   program.delete {id}          (only when it has no credentials; the id is added to cv:hidden_programs)
//   creds {program?}             -> { creds }   (with e-mail and view counts)
//   creds.import {program, rows:[{name,email,score,showGrade?}], issued?, showGrade?}  -> { created }
//   cred.update {id, patch:{name?,email?,score?,file?,issued?,showGrade?}}  -> { cred }
//   cred.revoke {id, reason, reasonPublic?} / cred.restore {id} / cred.delete {id}
//   feedback / feedback.read {id, read} / feedback.delete {id | ids}
//   creds.delete {ids:[...]}    -> { deleted }   (many at once; their files go too)
//   files.attach {pairs:[{id,file}]}
//   audit                        -> { entries }  (the last 200 changes, newest first)
//   files.attach {batchId} / files.finishBatch {batchId} / files.rollbackBatch {batchId, urls}
//   blobs.cleanup                -> { listed, deleted, failed, inUse }
//   backup                       -> { programs, creds, views, hidden, feedback, audit, exportedAt }
//   files.attach also takes keepOld and returns { previous, replaced }; files.revert {items:[{id,prev,cur}]} undoes it
//   files.discard {urls:[...]}  -> { deleted }   (uploaded files that ended up attached to no one: a failed batch rolls back)
import crypto from "node:crypto";
import { redis, K, clean, hashPw, pwOk, sign, authed, ipOf, limited, ownBlob, ownQuarantine, ready, settled, gate, readBody, cookieToken, setSession, clearSession, tokenTtl, SESSION, endSession, csrfOk, mac, macEq, secret, storeOf, addCookie } from "./_lib.js";
import { deleteFiles, release, privateStore, readFile, TYPES } from "./_files.js";
import { put } from "@vercel/blob";
import * as totp from "./_totp.js";
import { snapshot } from "./_backup.js";
import { makeId, tierOf, normalize } from "../src/core/id.js";
import { latinName } from "../src/core/names.js";
import { isValidCalendarDate } from "../src/core/dates.js";

const today = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10); // Baku date
/* equal-time comparison of two strings of any length */
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash("sha256").update(String(a)).digest(), crypto.createHash("sha256").update(String(b)).digest());

const date = (s) => (isValidCalendarDate(s) ? s : ""); /* a real day, not only the YYYY-MM-DD shape */

/* every change an admin makes is written to cv:audit (newest first, the last 200 kept) */
const AUDIT_MAX = 200;
async function audit(action, target, detail = "") {
  try {
    await redis.lpush(K.audit, { at: new Date().toISOString(), action, target: String(target).slice(0, 200), detail: String(detail).slice(0, 300) });
    await redis.ltrim(K.audit, 0, AUDIT_MAX - 1);
  } catch (e) { console.error("audit", e); } /* the log must never stop the change itself */
}
const parse = (x) => (typeof x === "string" ? JSON.parse(x) : x);

/* Blob files are deleted only AFTER Redis no longer points to them, and only when no credential uses them.
   A failed delete never undoes the change: the URL goes to cv:orphan_blobs for a later clean-up. */
/* returns { ok, recorded, queued, deleted, failed, inUse }: only files really removed count as deleted.
   recorded = every candidate is either gone or written to cv:orphan_blobs (nothing is lost track of).
   If the credentials can't be read, nothing is deleted (a file might still be in use): all candidates are
   queued as orphans instead, and blobs.cleanup checks them against the credentials later. */
async function dropBlobs(urls) {
  const list = [...new Set(urls.filter((u) => u && ownBlob(u)))];
  const out = { ok: true, recorded: true, queued: 0, deleted: [], failed: [], inUse: [] };
  if (!list.length) return out;
  let used;
  try { used = new Set(Object.values((await redis.hgetall(K.cred)) || {}).map((c) => c.file).filter(Boolean)); }
  catch (e) {
    console.error("blob check: credentials unreadable", e);
    out.ok = false; out.failed = list; out.queued = list.length;
    try { await redis.sadd(K.orphans, ...list); } catch (e2) { console.error("orphan note", e2); out.recorded = false; }
    return out;
  }
  const gone = list.filter((u) => (used.has(u) ? (out.inUse.push(u), false) : true));
  /* a Blob outage must not hold the request: after 8 s a delete counts as failed and is noted for later */
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
  try {
    for (let i = 0; i < gone.length; i += 100) {
      const part = gone.slice(i, i + 100);
      try { await deleteFiles(part, { abortSignal: ctl.signal }); out.deleted.push(...part); } /* __CV_BLOB_DEL: tests only */
      catch (e) { console.error("blob delete", e); out.failed.push(...part); }
    }
  } finally { clearTimeout(t); }
  if (out.failed.length) {
    out.ok = false; out.queued = out.failed.length;
    try { await redis.sadd(K.orphans, ...out.failed); } catch (e) { console.error("orphan note", e); out.recorded = false; }
  }
  if (out.deleted.length) { try { await redis.srem(K.orphans, ...out.deleted); } catch (e) { console.error("orphan note", e); } }
  return out;
}
const BATCH = (id) => `cv:batch:${id}`;
const batchOk = (id) => /^[A-Za-z0-9-]{8,64}$/.test(String(id || ""));

/* MFA sign-in ticket: after a correct password, a 5-minute HttpOnly cookie that only lets the holder try a code */
const MFA_COOKIE = "cv_mfa";
const mfaCookie = (res, v, ttl) => addCookie(res, `${MFA_COOKIE}=${v}; Path=/api; Max-Age=${ttl}; HttpOnly; Secure; SameSite=Strict`);
const readCookie = (req, name) => { const m = new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(String(req.headers.cookie || "")); return m ? decodeURIComponent(m[1]) : ""; };
async function ticket(ver, remember) {
  const p = Buffer.from(JSON.stringify({ exp: Date.now() + 5 * 60e3, v: ver, r: remember ? 1 : 0, n: crypto.randomBytes(9).toString("base64url") })).toString("base64url");
  return `${p}.${await mac(`mfa|${p}`)}`;
}
async function readTicket(t) {
  const [p, s] = String(t || "").split(".");
  if (!p || !s || !macEq(s, await mac(`mfa|${p}`))) return null;
  try { const j = JSON.parse(Buffer.from(p, "base64url").toString()); return j.exp > Date.now() ? j : null; } catch { return null; }
}
/* a TOTP code or a recovery code against the stored MFA record; returns the updated record or null */
async function mfaCheck(rec, input) {
  const m = rec?.mfa;
  if (!m?.on) return null;
  const raw = String(input || "").trim();
  if (/^\d{3}\s?\d{3}$/.test(raw)) {
    const st = totp.check(totp.open(m.secret, await secret()), raw, m.last ?? -1);
    return st < 0 ? null : { ...rec, mfa: { ...m, last: st } };
  }
  const h = totp.hashCode(raw), i = (m.rc || []).findIndex((x) => crypto.timingSafeEqual(Buffer.from(x), Buffer.from(h)));
  return i < 0 ? null : { ...rec, mfa: { ...m, rc: m.rc.filter((_, k) => k !== i) }, usedRecovery: true };
}

export default async function handler(req, res) {
  if (gate(req, res)) return;
  const ok = (j) => res.status(200).json(j), no = (code, msg) => res.status(code).json({ error: msg });
  const b = readBody(req);
  if (!b) return no(400, "The request could not be read.");
  if (typeof b.action !== "string") return no(400, "No action.");
  /* the session lives only in the HttpOnly cookie: tokens in bodies, queries or URLs are not accepted */
  const tok = cookieToken(req);
  const ip = ipOf(req);
  try {
    await ready();
    if (b.action === "status") {
      const rec = redis ? await redis.get(K.admin) : null;
      return ok({ store: !!redis, files: !!process.env.BLOB_READ_WRITE_TOKEN, filesPrivate: privateStore(), scanning: !!process.env.CLOUDMERSIVE_API_KEY,
        claimed: !!rec, setupOpen: !!process.env.ADMIN_SETUP_SECRET, signed: !!(redis && tok && (await authed(tok))), mfa: !!rec?.mfa?.on });
    }
    if (!csrfOk(req)) return no(403, "Missing request header. Reload the page and try again.");
    if (b.action === "logout") { if (tok && redis) await endSession(tok); clearSession(res); return ok({ ok: true }); }
    if (!redis) return no(503, "No store is connected yet. In Vercel open this project → Storage and connect the Upstash store, then redeploy.");

    if (b.action === "setup" || b.action === "login") {
      if (await limited("login", ip, 8, 15 * 60, { strict: true })) return no(429, "Too many tries. Wait 15 minutes.");
      const pw = String(b.password || "").slice(0, 512);
      const remember = b.remember !== false;
      const rec = await redis.get(K.admin);
      if (b.action === "setup") {
        if (rec) return no(409, "A password is already set. Sign in instead.");
        /* nobody can claim an empty registry: the first password needs the secret set in Vercel */
        const want = process.env.ADMIN_SETUP_SECRET || "";
        if (!want) return no(403, "Setting the first password is switched off. Add ADMIN_SETUP_SECRET in Vercel → Settings → Environment Variables, redeploy, then enter it here.");
        if (!same(b.setupSecret || "", want)) return no(403, "The setup secret is wrong.");
        if (!(await settled())) return no(503, "The registry is moving to its new database. Try again in a minute.");
        if (pw.length < 10) return no(400, "Use at least 10 characters.");
        const set = await redis.set(K.admin, { ...hashPw(pw), ver: 1, at: Date.now() }, { nx: true });
        if (!set) return no(409, "A password is already set. Sign in instead.");
        setSession(res, await sign(1, remember), remember ? SESSION.remember : SESSION.short);
        return ok({ ok: true });
      }
      if (!pwOk(pw, rec)) return no(401, "Wrong password.");
      /* with MFA on, the password alone only earns a 5-minute ticket to enter the code */
      if (rec.mfa?.on) { mfaCookie(res, encodeURIComponent(await ticket(rec.ver, remember)), 300); return ok({ mfa: true }); }
      setSession(res, await sign(rec.ver, remember), remember ? SESSION.remember : SESSION.short);
      return ok({ ok: true });
    }

    if (b.action === "mfa.verify") {
      if (await limited("mfa", ip, 6, 5 * 60, { strict: true })) return no(429, "Too many codes. Wait 5 minutes.");
      const t = await readTicket(readCookie(req, MFA_COOKIE));
      if (!t) { mfaCookie(res, "", 0); return no(401, "The sign-in expired. Enter the password again."); }
      /* at most 5 tries per ticket, wherever they come from */
      const tries = await redis.incr(`cv:mfa:try:${t.n}`); if (tries === 1) await redis.expire(`cv:mfa:try:${t.n}`, 300);
      if (tries > 5) { mfaCookie(res, "", 0); return no(429, "Too many codes. Enter the password again."); }
      const rec = await redis.get(K.admin);
      if (!rec || rec.ver !== t.v) { mfaCookie(res, "", 0); return no(401, "The sign-in expired. Enter the password again."); }
      const next = await mfaCheck(rec, b.code);
      if (!next) return no(401, "That code is not right.");
      const { usedRecovery, ...save } = next;
      await redis.set(K.admin, save);
      if (usedRecovery) await audit("mfa.recovery.used", "admin", `${save.mfa.rc.length} recovery codes left`);
      mfaCookie(res, "", 0);
      setSession(res, await sign(rec.ver, !!t.r), t.r ? SESSION.remember : SESSION.short); /* a fresh session id */
      return ok({ ok: true, recoveryLeft: usedRecovery ? save.mfa.rc.length : undefined });
    }

    if (b.action === "mfa.reset") {
      /* locked out (phone lost, no recovery codes): the password plus ADMIN_SETUP_SECRET, set again in Vercel for
         the occasion, turn MFA off. 3 tries an hour. */
      if (await limited("mfareset", ip, 3, 3600, { strict: true })) return no(429, "Too many tries. Wait an hour.");
      const want = process.env.ADMIN_SETUP_SECRET || "";
      const rec = await redis.get(K.admin);
      if (!want) return no(403, "Add ADMIN_SETUP_SECRET in Vercel, redeploy, then try again.");
      if (!same(b.setupSecret || "", want) || !pwOk(String(b.password || ""), rec)) return no(403, "The password or the setup secret is wrong.");
      await redis.set(K.admin, { ...rec, mfa: undefined, ver: (rec.ver || 1) + 1 });
      await audit("mfa.reset", "admin", "two-step sign-in turned off with the setup secret; every session ended");
      return ok({ ok: true });
    }

    if (!(await authed(tok))) {
      clearSession(res);
      /* guessing at tokens is throttled too */
      if (await limited("authfail", ip, 30, 60, { strict: true })) { res.setHeader("Retry-After", "60"); return no(429, "Too many tries. Wait a minute."); }
      return no(401, "Signed out. Sign in again.");
    }
    /* signed in: generous, but bounded */
    if (await limited("admin", ip, 600, 60, { strict: true })) { res.setHeader("Retry-After", "60"); return no(429, "Too many requests. Wait a minute."); }

    switch (b.action) {
      case "password": {
        const rec = await redis.get(K.admin);
        if (!pwOk(b.password, rec)) return no(401, "The current password is wrong.");
        if (String(b.next || "").length < 10) return no(400, "Use at least 10 characters.");
        const ver = (rec.ver || 1) + 1;
        await redis.set(K.admin, { ...hashPw(b.next), ver, at: Date.now() });
        await audit("password.change", "admin", "every other session signed out");
        const ttl = tokenTtl(tok);
        await endSession(tok);
        setSession(res, await sign(ver, ttl === SESSION.remember), ttl); /* rotated: a new session id */
        return ok({ ok: true });
      }
      /* ───── two-step sign-in (TOTP) ───── */
      case "mfa.begin": {
        if (await limited("mfaset", ip, 10, 3600, { strict: true })) return no(429, "Too many tries. Wait an hour.");
        const sec = totp.newSecret();
        await redis.set("cv:mfa:pending", totp.seal(sec, await secret()), { ex: 600 });
        return ok({ secret: sec, uri: totp.uri(sec) });
      }
      case "mfa.enable": {
        if (await limited("mfaset", ip, 10, 3600, { strict: true })) return no(429, "Too many tries. Wait an hour.");
        const rec = await redis.get(K.admin), pend = await redis.get("cv:mfa:pending");
        if (!pwOk(String(b.password || ""), rec)) return no(401, "The password is wrong.");
        if (!pend) return no(410, "The setup expired. Start again.");
        const sec = totp.open(pend, await secret()), st = totp.check(sec, b.code);
        if (st < 0) return no(401, "That code is not right. Check the phone's clock and try the newest code.");
        const codes = totp.recoveryCodes(), ver = (rec.ver || 1) + 1;
        await redis.set(K.admin, { ...rec, ver, mfa: { on: true, secret: totp.seal(sec, await secret()), last: st, rc: codes.map(totp.hashCode), at: Date.now() } });
        await redis.del("cv:mfa:pending");
        await audit("mfa.enable", "admin", "two-step sign-in on; every other session ended");
        const ttl = tokenTtl(tok); await endSession(tok); setSession(res, await sign(ver, ttl === SESSION.remember), ttl);
        return ok({ recovery: codes }); /* shown once; the store keeps only their hashes */
      }
      case "mfa.disable": case "mfa.recovery": {
        if (await limited("mfaset", ip, 10, 3600, { strict: true })) return no(429, "Too many tries. Wait an hour.");
        const rec = await redis.get(K.admin);
        if (!pwOk(String(b.password || ""), rec)) return no(401, "The password is wrong.");
        const next = await mfaCheck(rec, b.code);
        if (!next) return no(401, "That code is not right.");
        const ver = (rec.ver || 1) + 1, ttl = tokenTtl(tok);
        if (b.action === "mfa.disable") {
          const { mfa: _drop, ...rest } = rec; void _drop;
          await redis.set(K.admin, { ...rest, ver });
          await audit("mfa.disable", "admin", "two-step sign-in off; every other session ended");
          await endSession(tok); setSession(res, await sign(ver, ttl === SESSION.remember), ttl);
          return ok({ ok: true });
        }
        const codes = totp.recoveryCodes();
        await redis.set(K.admin, { ...next, usedRecovery: undefined, mfa: { ...next.mfa, rc: codes.map(totp.hashCode) } });
        await audit("mfa.recovery.new", "admin", "new recovery codes; the old ones no longer work");
        return ok({ recovery: codes });
      }
      /* ───── uploads: a file is attached only after it left quarantine with a clean scan ───── */
      case "files.scan": {
        if (await limited("scan", ip, 300, 3600, { strict: true })) return no(429, "Too many files this hour. Wait and try again.");
        const url = String(b.url || "");
        if (!ownQuarantine(url)) return no(400, "That file is not in this site's quarantine.");
        const r = await release(url);
        if (!r.ok) {
          /* refused or not scanned: the file stays in quarantine (Blob removes it after a day) and is never attached */
          if (r.reason === "scan-infected") { await deleteFiles([url]).catch(() => {}); await audit("files.scan.blocked", url.split("/").pop(), r.detail || "flagged by the virus scan"); }
          const msg = {
            "scan-unavailable": "Virus scanning is not set up yet (CLOUDMERSIVE_API_KEY). The file stays in quarantine and is not attached.",
            "scan-infected": "The virus scan flagged this file. It was deleted and not attached.",
            "scan-timeout": "The virus scan did not answer in time. The file stays in quarantine; try again.",
            "pdf-active-content": "This PDF contains scripts, actions or embedded files, which a certificate must not have.",
            "pdf-encrypted": "This PDF is password-protected or encrypted. Export it again without protection.",
            "type-mismatch": "The file's contents do not match its extension.", "unknown-type": "Only PDF, PNG or JPG files.",
          }[r.reason] || `The file could not be checked (${r.reason}). It stays in quarantine and is not attached.`;
          return no(r.reason === "scan-unavailable" ? 503 : 422, msg);
        }
        await deleteFiles([url]).catch((e) => console.error("quarantine cleanup", e?.message));
        await redis.hset(K.filesha, { [r.url]: { sha256: r.sha256, size: r.size, engine: r.engine, at: new Date().toISOString() } });
        return ok({ url: r.url, sha256: r.sha256 });
      }
      case "files.privatize": {
        /* move up to 10 older public files into the private store per call: copy, repoint, then delete the public copy */
        if (!privateStore()) return no(409, "Connect a private Blob store first (BLOB_PRIVATE_READ_WRITE_TOKEN).");
        const all = Object.values((await redis.hgetall(K.cred)) || {});
        const todo = all.filter((c) => c.file && storeOf(c.file) === "pub");
        const moved = [], failed = [];
        for (const c of todo.slice(0, 10)) {
          try {
            const { bytes } = await readFile(c.file);
            const path = new URL(c.file).pathname.slice(1).replace(/-[A-Za-z0-9]+(\.[a-z]+)$/i, "$1"), ext = path.split(".").pop().toLowerCase();
            const out = await put(path, bytes, { access: "private", token: process.env.BLOB_PRIVATE_READ_WRITE_TOKEN, contentType: TYPES[ext], addRandomSuffix: true });
            const fresh = await redis.hget(K.cred, c.id);
            if (!fresh || fresh.file !== c.file) { await deleteFiles([out.url]); continue; } /* changed meanwhile: leave it */
            await redis.hset(K.cred, { [c.id]: { ...fresh, file: out.url, v: Date.now(), updatedAt: new Date().toISOString() } });
            await redis.hset(K.filesha, { [out.url]: { sha256: crypto.createHash("sha256").update(bytes).digest("hex"), size: bytes.length, at: new Date().toISOString(), moved: true } });
            moved.push(c.file);
          } catch (e) { console.error("privatize", c.id, e?.message); failed.push(c.id); }
        }
        if (moved.length) await dropBlobs(moved);
        if (moved.length) await audit("files.privatize", `${moved.length} files`, "moved from the public store to the private store");
        return ok({ moved: moved.length, failed: failed.length, left: Math.max(0, todo.length - moved.length) });
      }
      case "programs":
        return ok({ programs: Object.values((await redis.hgetall(K.prog)) || {}) });
      case "program.save": {
        const p = b.program || {};
        const id = String(p.id || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
        if (id.length < 2) return no(400, "The short code needs 2–12 letters or digits, e.g. WELLOPS.");
        if (!clean(p.title)) return no(400, "Give the program a title.");
        for (const k of ["start", "end"]) if (p[k] && !date(p[k])) return no(400, `"${clean(p[k], 20)}" is not a real date. Use YYYY-MM-DD.`);
        const prog = {
          id, title: clean(p.title, 140), org: clean(p.org, 120), team: clean(p.team, 120), instructor: clean(p.instructor, 160),
          start: date(p.start), end: date(p.end), sessions: Math.max(0, Math.min(500, +p.sessions || 0)), hours: Math.max(0, Math.min(5000, +p.hours || 0)),
          summary: clean(p.summary, 600), quiz: clean(p.quiz, 160),
          skills: (Array.isArray(p.skills) ? p.skills : String(p.skills || "").split(",")).map((s) => clean(s, 60)).filter(Boolean).slice(0, 12),
        };
        const before = await redis.hget(K.prog, id);
        await redis.hset(K.prog, { [id]: prog });
        await redis.srem(K.hidden, id); /* added again: the home page may list it again */
        /* the training's name and details are on every share card of its credentials: new version for each */
        if (before && JSON.stringify(parse(before)) !== JSON.stringify(prog)) {
          const now = Date.now(), mine = Object.values((await redis.hgetall(K.cred)) || {}).filter((c) => c.program === id);
          for (let i = 0; i < mine.length; i += 500) await redis.hset(K.cred, Object.fromEntries(mine.slice(i, i + 500).map((c) => [c.id, { ...c, v: now }])));
        }
        await audit("program.save", id, prog.title);
        return ok({ program: prog });
      }
      case "program.delete": {
        const all = Object.values((await redis.hgetall(K.cred)) || {});
        if (all.some((c) => c.program === b.id)) return no(409, "This program still has credentials. Delete those first.");
        await redis.hdel(K.prog, String(b.id));
        await redis.sadd(K.hidden, String(b.id)); /* a season program deleted here must not come back on the home page */
        await audit("program.delete", String(b.id));
        return ok({});
      }
      case "creds": {
        const all = Object.values((await redis.hgetall(K.cred)) || {}).filter((c) => !b.program || c.program === b.program);
        const views = (await redis.hgetall(K.views)) || {};
        /* fileLink: the admin opens files through /f/ with the session cookie; the storage URL stays for bookkeeping */
        const link = (c) => { if (!c.file) return ""; const ext = (/\.([a-z]+)$/i.exec(new URL(c.file).pathname) || [])[1] || "pdf"; return `/f/${c.id}.${ext.toLowerCase().replace("jpeg", "jpg")}?admin=1`; };
        return ok({ creds: all.map((c) => ({ ...c, fileLink: link(c), tier: tierOf(c.score), views: +views[c.id] || 0 })).sort((a, z) => String(a.name).localeCompare(String(z.name), "az")) });
      }
      case "creds.import": {
        const prog = await redis.hget(K.prog, String(b.program));
        if (!prog) return no(400, "Pick a program first.");
        const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 2000);
        const have = new Set(Object.keys((await redis.hgetall(K.cred)) || {}));
        if (b.issued && !date(b.issued)) return no(400, `"${clean(b.issued, 20)}" is not a real date. Use YYYY-MM-DD.`);
        const issued = date(b.issued) || today(), out = {}, created = [];
        for (const r of rows) {
          const name = latinName(clean(r.name, 120)), score = Math.round(Math.max(0, Math.min(100, Number(String(r.score).replace(",", ".")))) * 10) / 10;
          if (!name || !Number.isFinite(score)) continue;
          let id; do id = makeId(prog.id); while (have.has(id) || out[id]);
          const showGrade = (r.showGrade ?? b.showGrade) === true; /* private unless the admin ticks it */
          const source = b.source === "manual" ? "manual" : "bulk-import";
          const now = new Date().toISOString();
          /* provenance: where the record came from and when; admin-only, pub() never shows it */
          const c = { id, program: prog.id, name, email: clean(r.email, 160), score, tier: tierOf(score), showGrade, issued, file: "", at: Date.now(), v: Date.now(),
            source, createdAt: now, updatedAt: now };
          out[id] = c; created.push(c);
        }
        if (created.length) {
          await redis.hset(K.cred, out);
          if (created.length === 1) await audit("cred.create", created[0].id, created[0].name);
          else await audit("bulk.import", prog.id, `${created.length} credentials (${created[0].id} … ${created.at(-1).id})`);
        }
        return ok({ created });
      }
      case "cred.update": {
        const id = normalize(b.id), c = await redis.hget(K.cred, id);
        if (!c) return no(404, "No such credential.");
        const p = b.patch || {};
        if ("name" in p) c.name = latinName(clean(p.name, 120)) || c.name;
        if ("email" in p) c.email = clean(p.email, 160);
        if ("score" in p && Number.isFinite(+p.score)) { c.score = Math.max(0, Math.min(100, +p.score)); c.tier = tierOf(c.score); }
        if ("issued" in p) { if (!date(p.issued)) return no(400, `"${clean(p.issued, 20)}" is not a real date. Use YYYY-MM-DD.`); c.issued = p.issued; }
        if ("showGrade" in p) c.showGrade = p.showGrade !== false;
        if ("showFile" in p) c.showFile = p.showFile !== false;
        let oldFile = "", fileNew = false;
        if ("file" in p) {
          if (p.file !== "" && !ownBlob(p.file)) return no(400, "That file is not in this site's store.");
          if (c.file && c.file !== p.file) oldFile = c.file; /* remembered, deleted only after the new record is saved */
          if (p.file && p.file !== c.file) fileNew = true;
          c.file = p.file;
        }
        c.v = Date.now(); c.updatedAt = new Date().toISOString();
        if (fileNew) c.fileAttachedAt = c.updatedAt;
        await redis.hset(K.cred, { [id]: c });
        if (oldFile) await dropBlobs([oldFile]);
        await audit("cred.update", id, `${c.name} · ${Object.keys(p).join(", ")}`);
        return ok({ cred: c });
      }
      case "files.attach": {
        /* returns the snapshot of what each credential pointed to before, so a failed batch can be put back.
           keepOld: the caller sends several batches and deletes the replaced files itself once all of them worked */
        const pairs = (Array.isArray(b.pairs) ? b.pairs : []).slice(0, 2000), upd = {}, previous = {};
        const all = (await redis.hgetall(K.cred)) || {};
        for (const { id, file } of pairs) {
          const c = all[normalize(id)];
          if (c && ownBlob(file)) { const now = new Date().toISOString(); previous[c.id] = c.file || ""; upd[c.id] = { ...c, file, v: Date.now(), updatedAt: now, fileAttachedAt: now }; }
        }
        if (!Object.keys(upd).length) return ok({ attached: 0, previous });
        /* batchId: the "before" state is saved on the server first (15 min), so files.rollbackBatch can undo it
           even if the browser lost every answer; files.finishBatch closes it and drops the replaced files */
        if (b.batchId !== undefined) {
          if (!batchOk(b.batchId)) return no(400, "Bad batch id.");
          await redis.hset(BATCH(b.batchId), Object.fromEntries(Object.keys(upd).map((id) => [id, { prev: previous[id], cur: upd[id].file }])));
          await redis.expire(BATCH(b.batchId), 900);
        }
        await redis.hset(K.cred, upd);
        const replaced = Object.entries(previous).filter(([id, f]) => f && f !== upd[id].file).map(([, f]) => f);
        if (!b.keepOld && b.batchId === undefined) await dropBlobs(replaced);
        await audit("files.attach", `${Object.keys(upd).length} credentials`, Object.keys(upd).slice(0, 8).join(", "));
        return ok({ attached: Object.keys(upd).length, previous, replaced });
      }
      case "files.finishBatch": {
        /* 1) drop the replaced PDFs (or queue them as orphans), 2) only then forget the snapshot.
           urls: the replaced files the browser was told about, used too in case the 15-minute snapshot expired */
        if (!batchOk(b.batchId)) return no(400, "Bad batch id.");
        const snap = Object.values((await redis.hgetall(BATCH(b.batchId))) || {}).map(parse);
        const extra = (Array.isArray(b.urls) ? b.urls : []).slice(0, 2000).map(String);
        const r = await dropBlobs([...snap.map((x) => x.prev).filter(Boolean), ...extra]);
        if (!r.recorded) return no(503, "The old PDFs could not be deleted or noted for later. Nothing was lost: try the clean-up again.");
        await redis.del(BATCH(b.batchId));
        return ok({ deleted: r.deleted.length, queued: r.queued, done: r.ok });
      }
      case "files.rollbackBatch": {
        /* undo a batch from the server's own snapshot, then delete its uploads that nobody points to */
        if (!batchOk(b.batchId)) return no(400, "Bad batch id.");
        const snap = (await redis.hgetall(BATCH(b.batchId))) || {}, all = (await redis.hgetall(K.cred)) || {}, upd = {};
        for (const [id, raw] of Object.entries(snap)) {
          const s = parse(raw), c = all[id];
          if (c && c.file === s.cur) upd[id] = { ...c, file: s.prev || "", v: Date.now(), updatedAt: new Date().toISOString() };
        }
        if (Object.keys(upd).length) await redis.hset(K.cred, upd);
        const extra = (Array.isArray(b.urls) ? b.urls : []).slice(0, 2000).map(String);
        const r = await dropBlobs([...Object.values(snap).map((x) => parse(x).cur), ...extra]);
        await redis.del(BATCH(b.batchId));
        await audit("files.rollbackBatch", `${Object.keys(upd).length} credentials`, `${r.deleted.length} uploads deleted${r.failed.length ? `, ${r.failed.length} kept as orphans` : ""}`);
        return ok({ reverted: Object.keys(upd).length, deleted: r.deleted.length, failed: r.failed.length });
      }
      case "blobs.cleanup": {
        /* try again on every file a failed delete left behind; files that a credential uses are not orphans */
        const list = (await redis.smembers(K.orphans)) || [];
        const r = await dropBlobs(list);
        if (r.inUse.length) await redis.srem(K.orphans, ...r.inUse);
        const bad = list.filter((u) => !ownBlob(u));
        if (bad.length) await redis.srem(K.orphans, ...bad);
        await audit("blobs.cleanup", `${list.length} listed`, `${r.deleted.length} deleted, ${r.failed.length} still failing, ${r.inUse.length} in use`);
        return ok({ listed: list.length, deleted: r.deleted.length, failed: r.failed.length, inUse: r.inUse.length });
      }
      case "files.revert": {
        /* undo files.attach: each credential gets its previous file back, but only if it still has the file we set */
        const items = (Array.isArray(b.items) ? b.items : []).slice(0, 2000), all = (await redis.hgetall(K.cred)) || {}, upd = {};
        for (const { id, prev, cur } of items) {
          const c = all[normalize(id)];
          if (c && c.file === cur && (prev === "" || ownBlob(prev))) upd[c.id] = { ...c, file: prev, v: Date.now(), updatedAt: new Date().toISOString() };
        }
        if (Object.keys(upd).length) { await redis.hset(K.cred, upd); await audit("files.revert", `${Object.keys(upd).length} credentials`, "a failed bulk upload was rolled back"); }
        return ok({ reverted: Object.keys(upd).length });
      }
      case "audit":
        return ok({ entries: ((await redis.lrange(K.audit, 0, AUDIT_MAX - 1)) || []).map(parse) });
      case "backup": {
        /* everything needed to rebuild the registry, with a checksum of each attached file and of the whole
           snapshot; the files themselves come with the automatic backup (scripts/backup.mjs) */
        const snap = await snapshot(redis);
        await audit("backup.export", "registry", `${snap.creds.length} credentials, ${snap.files.length} files listed`);
        return ok(snap);
      }
      case "files.discard": {
        /* only this store's certificate files, and never one a credential points to */
        const urls = [...new Set((Array.isArray(b.urls) ? b.urls : []).slice(0, 2000).map(String))].filter(ownBlob);
        const inUse = new Set(Object.values((await redis.hgetall(K.cred)) || {}).map((c) => c.file).filter(Boolean));
        const r = await dropBlobs(urls.filter((u) => !inUse.has(u)));
        if (r.deleted.length || r.failed.length) await audit("files.discard", `${r.deleted.length} files`, `uploaded files no credential uses${r.failed.length ? `; ${r.failed.length} kept as orphans` : ""}`);
        return ok({ deleted: r.deleted.length, failed: r.failed.length });
      }
      case "cred.revoke": case "cred.restore": {
        const id = normalize(b.id), c = await redis.hget(K.cred, id);
        if (!c) return no(404, "No such credential.");
        c.revoked = b.action === "cred.revoke"; c.reason = c.revoked ? clean(b.reason, 300) : ""; c.reasonPublic = c.revoked && b.reasonPublic === true; c.v = Date.now(); c.updatedAt = new Date().toISOString();
        await redis.hset(K.cred, { [id]: c });
        await audit(b.action, id, c.revoked ? `${c.name} · ${c.reason}${c.reasonPublic ? " (public)" : ""}` : c.name);
        return ok({ cred: c });
      }
      case "cred.delete": {
        const id = normalize(b.id), c = await redis.hget(K.cred, id);
        await redis.hdel(K.cred, id); await redis.hdel(K.views, id);
        if (c?.file) await dropBlobs([c.file]); /* the record goes first, then its PDF */
        if (c) await audit("cred.delete", id, c.name);
        return ok({});
      }
      case "feedback": {
        const all = Object.values((await redis.hgetall(K.feedback)) || {}).map((x) => (typeof x === "string" ? JSON.parse(x) : x));
        return ok({ messages: all.sort((x, y) => (x.at < y.at ? 1 : -1)) });
      }
      case "feedback.read": {
        const m = await redis.hget(K.feedback, String(b.id || ""));
        if (!m) return no(404, "Not found.");
        const v = typeof m === "string" ? JSON.parse(m) : m;
        await redis.hset(K.feedback, { [v.id]: { ...v, read: b.read !== false } });
        await audit(b.read !== false ? "feedback.read" : "feedback.unread", v.id, `category: ${v.category || "other"}`); /* no personal data in the log */
        return ok({});
      }
      case "feedback.delete": {
        const ids = (Array.isArray(b.ids) ? b.ids : [b.id]).map((x) => String(x || "")).filter(Boolean).slice(0, 1000);
        if (!ids.length) return ok({ deleted: 0 });
        const gone = (await Promise.all(ids.map((id) => redis.hget(K.feedback, id)))).filter(Boolean).map(parse);
        await redis.hdel(K.feedback, ...ids);
        for (const m of gone) await audit("feedback.delete", m.id, "Feedback deleted"); /* the message and who sent it leave no trace */
        return ok({ deleted: gone.length });
      }
      case "creds.delete": {
        const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).slice(0, 2000).map((x) => normalize(x)))];
        if (!ids.length) return ok({ deleted: 0 });
        const all = (await redis.hgetall(K.cred)) || {};
        const hit = ids.filter((id) => all[id]);
        if (hit.length) {
          await redis.hdel(K.cred, ...hit); await redis.hdel(K.views, ...hit);
          await dropBlobs(hit.map((id) => all[id].file));
          await audit("creds.delete", `${hit.length} credentials`, hit.slice(0, 8).join(", "));
        }
        return ok({ deleted: hit.length });
      }
      default:
        return no(400, "Unknown action.");
    }
  } catch (e) {
    console.error("admin", b.action, e);
    return no(500, "Something went wrong on the server. Try again.");
  }
}
