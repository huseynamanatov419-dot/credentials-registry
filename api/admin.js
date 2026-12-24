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
import { redis, K, clean, hashPw, pwOk, sign, authed, ipOf, limited, ownBlob, ready, settled, gate, readBody, cookieToken, setSession, clearSession, tokenTtl, SESSION } from "./_lib.js";
import { del as delBlob } from "@vercel/blob";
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
      try { await (globalThis.__CV_BLOB_DEL || delBlob)(part, { abortSignal: ctl.signal }); out.deleted.push(...part); } /* __CV_BLOB_DEL: tests only */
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

export default async function handler(req, res) {
  if (gate(req, res)) return;
  const ok = (j) => res.status(200).json(j), no = (code, msg) => res.status(code).json({ error: msg });
  const b = readBody(req);
  if (!b) return no(400, "The request could not be read.");
  /* the session lives in an HttpOnly cookie; a token in the body is still accepted for scripts and tests */
  const tok = cookieToken(req) || (typeof b.token === "string" ? b.token : "");
  try {
    await ready();
    if (b.action === "status") return ok({ store: !!redis, files: !!process.env.BLOB_READ_WRITE_TOKEN, claimed: !!(redis && (await redis.get(K.admin))), setupOpen: !!process.env.ADMIN_SETUP_SECRET, signed: !!(redis && tok && (await authed(tok))) });
    if (b.action === "logout") { clearSession(res); return ok({ ok: true }); }
    if (!redis) return no(503, "No store is connected yet. In Vercel open this project → Storage and connect the Upstash store, then redeploy.");

    if (b.action === "setup" || b.action === "login") {
      if (await limited("login", ipOf(req), 8, 15 * 60)) return no(429, "Too many tries. Wait 15 minutes.");
      const pw = String(b.password || "");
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
      setSession(res, await sign(rec.ver, remember), remember ? SESSION.remember : SESSION.short);
      return ok({ ok: true });
    }

    if (!(await authed(tok))) {
      clearSession(res);
      /* guessing at tokens is throttled too */
      if (await limited("authfail", ipOf(req), 30, 60)) { res.setHeader("Retry-After", "60"); return no(429, "Too many tries. Wait a minute."); }
      return no(401, "Signed out. Sign in again.");
    }

    switch (b.action) {
      case "password": {
        const rec = await redis.get(K.admin);
        if (!pwOk(b.password, rec)) return no(401, "The current password is wrong.");
        if (String(b.next || "").length < 10) return no(400, "Use at least 10 characters.");
        const ver = (rec.ver || 1) + 1;
        await redis.set(K.admin, { ...hashPw(b.next), ver, at: Date.now() });
        await audit("password.change", "admin", "every other session signed out");
        const ttl = tokenTtl(tok);
        setSession(res, await sign(ver, ttl === SESSION.remember), ttl);
        return ok({ ok: true });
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
        return ok({ creds: all.map((c) => ({ ...c, tier: tierOf(c.score), views: +views[c.id] || 0 })).sort((a, z) => String(a.name).localeCompare(String(z.name), "az")) });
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
        /* everything needed to rebuild the registry (not the PDF files themselves: those stay in Blob, linked by URL) */
        const [programs, creds, views, hidden, feedback, log, orphans] = await Promise.all([
          redis.hgetall(K.prog), redis.hgetall(K.cred), redis.hgetall(K.views), redis.smembers(K.hidden), redis.hgetall(K.feedback), redis.lrange(K.audit, 0, AUDIT_MAX - 1), redis.smembers(K.orphans),
        ]);
        await audit("backup.export", "registry", `${Object.keys(creds || {}).length} credentials`);
        return ok({
          format: "credentials-registry-backup", version: 1, exportedAt: new Date().toISOString(),
          programs: Object.values(programs || {}), creds: Object.values(creds || {}), views: views || {}, hidden: hidden || [],
          feedback: Object.values(feedback || {}).map(parse), audit: (log || []).map(parse), orphanBlobs: orphans || [],
        });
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
