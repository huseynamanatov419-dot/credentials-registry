// Regression tests for the second hardening pass: CSRF header, cookie-only sessions with server-side ids,
// session rotation, TOTP two-step sign-in with recovery codes, signed file links, quarantine + scan decisions,
// CSPRNG credential ids, fuzzed inputs, backup integrity and cache headers. In-memory store, no network.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { memoryRedis, call } from "./_store.mjs";

const store = memoryRedis();
globalThis.__CV_REDIS = store;
process.env.ADMIN_SETUP_SECRET = "sec2-setup-secret";
process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_SECTWO_x";
const BLOB = "https://sectwo.public.blob.vercel-storage.com/certs/SECTWO";
let admin, verify, feedback, file, totp, files, idm, canon, restoreCore, backupMod;
let cookie = "";
const ck = (h) => decodeURIComponent((/cv_admin=([^;]*)/.exec(String(h["set-cookie"])) || [])[1] || "");
const A = (action, extra = {}, opt = {}) => call(admin, { body: { action, ...extra }, headers: { cookie: `cv_admin=${encodeURIComponent(cookie)}`, ...(opt.headers || {}) }, ip: opt.ip || "10.2.0.1" });
const PW = "sec2-password-123";

/* run a GET handler that takes (req, res, deps) */
async function get(handler, query, { headers = {}, deps } = {}) {
  const out = { status: 200, headers: {}, body: undefined };
  const res = {
    status(c) { out.status = c; return res; }, setHeader(k, v) { out.headers[k.toLowerCase()] = v; return res; },
    json(j) { out.body = j; return res; }, end(x) { if (x !== undefined) out.body = x; return res; },
  };
  await handler({ method: "GET", query, headers: { "x-real-ip": "10.3.0.1", host: "localhost", ...headers } }, res, deps);
  return out;
}

before(async () => {
  ({ default: admin } = await import("../api/admin.js"));
  ({ default: verify } = await import("../api/verify.js"));
  ({ default: feedback } = await import("../api/feedback.js"));
  ({ default: file } = await import("../api/file.js"));
  totp = await import("../api/_totp.js");
  files = await import("../api/_files.js");
  idm = await import("../src/core/id.js");
  canon = await import("../src/core/canon.js");
  restoreCore = await import("../scripts/restore-core.mjs");
  backupMod = await import("../api/_backup.js");
  const s = await call(admin, { body: { action: "setup", password: PW, setupSecret: "sec2-setup-secret" } });
  assert.equal(s.status, 200);
  cookie = ck(s.headers);
  assert.equal((await A("program.save", { program: { id: "SECTWO", title: "Security Two" } })).status, 200);
});

test("csrf: admin changes without the custom header are refused", async () => {
  const r = await A("programs", {}, { headers: { "x-cv-csrf": undefined } });
  assert.equal(r.status, 403);
  assert.equal((await A("programs")).status, 200);
});

test("session: a token in the body is no longer accepted; only the cookie signs in", async () => {
  const r = await call(admin, { body: { action: "programs", token: cookie } });
  assert.equal(r.status, 401);
});

test("session: logout kills that session at once, even for a copied cookie", async () => {
  const s = await call(admin, { body: { action: "login", password: PW }, ip: "10.2.0.9" });
  const copy = ck(s.headers);
  const use = (c) => call(admin, { body: { action: "programs" }, headers: { cookie: `cv_admin=${encodeURIComponent(c)}` } });
  assert.equal((await use(copy)).status, 200);
  await call(admin, { body: { action: "logout" }, headers: { cookie: `cv_admin=${encodeURIComponent(copy)}` } });
  assert.equal((await use(copy)).status, 401, "the copy stopped working with the logout");
  assert.equal((await use(cookie)).status, 200, "other sessions unaffected");
});

test("session: password change rotates the session and ends the others", async () => {
  const other = ck((await call(admin, { body: { action: "login", password: PW }, ip: "10.2.0.10" })).headers);
  const r = await A("password", { password: PW, next: PW + "-x" });
  assert.equal(r.status, 200);
  const fresh = ck(r.headers);
  assert.notEqual(fresh, cookie);
  const use = (c) => call(admin, { body: { action: "programs" }, headers: { cookie: `cv_admin=${encodeURIComponent(c)}` } });
  assert.equal((await use(cookie)).status, 401, "the old cookie is dead");
  assert.equal((await use(other)).status, 401, "other sessions ended");
  cookie = fresh;
  assert.equal((await use(cookie)).status, 200);
  const back = await A("password", { password: PW + "-x", next: PW });
  cookie = ck(back.headers);
});

test("mfa: enrol with a TOTP code, then the password alone is not enough; replay and wrong codes fail; recovery works once", async () => {
  const b = await A("mfa.begin");
  assert.equal(b.status, 200);
  assert.match(b.body.uri, /^otpauth:\/\/totp\//);
  const now = totp.step();
  assert.equal((await A("mfa.enable", { code: "000000", password: PW })).status, 401);
  const en = await A("mfa.enable", { code: totp.code(b.body.secret, now), password: PW });
  assert.equal(en.status, 200, JSON.stringify(en.body));
  assert.equal(en.body.recovery.length, 10);
  cookie = ck(en.headers); /* rotated */
  const rec = await store.get("cv:admin");
  assert.ok(!JSON.stringify(rec).includes(b.body.secret), "the TOTP secret is stored encrypted");
  assert.ok(!JSON.stringify(rec).includes(en.body.recovery[0]), "recovery codes are stored as hashes");

  const login = await call(admin, { body: { action: "login", password: PW }, ip: "10.2.1.1" });
  assert.equal(login.status, 200);
  assert.equal(login.body.mfa, true);
  assert.ok(!/cv_admin=[^;]/.test(String(login.headers["set-cookie"])), "no session before the code");
  const ticket = /cv_mfa=([^;]*)/.exec(String(login.headers["set-cookie"]))[1];
  const V = (code, ip = "10.2.1.1") => call(admin, { body: { action: "mfa.verify", code }, headers: { cookie: `cv_mfa=${ticket}` }, ip });
  assert.equal((await V("123456")).status, 401);
  assert.equal((await V(totp.code(b.body.secret, now))).status, 401, "the code used to enrol cannot be replayed");
  const ok = await V(totp.code(b.body.secret, now + 1));
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.match(String(ok.headers["set-cookie"]), /cv_mfa=; Path=\/api; Max-Age=0/);

  const l2 = await call(admin, { body: { action: "login", password: PW }, ip: "10.2.1.2" });
  const t2 = /cv_mfa=([^;]*)/.exec(String(l2.headers["set-cookie"]))[1];
  const R = (code) => call(admin, { body: { action: "mfa.verify", code }, headers: { cookie: `cv_mfa=${t2}` }, ip: "10.2.1.2" });
  const rc = en.body.recovery[0];
  const r1 = await R(rc);
  assert.equal(r1.status, 200);
  assert.equal(r1.body.recoveryLeft, 9);
  const l3 = await call(admin, { body: { action: "login", password: PW }, ip: "10.2.1.3" });
  const t3 = /cv_mfa=([^;]*)/.exec(String(l3.headers["set-cookie"]))[1];
  assert.equal((await call(admin, { body: { action: "mfa.verify", code: rc }, headers: { cookie: `cv_mfa=${t3}` }, ip: "10.2.1.3" })).status, 401, "a recovery code works once");

  /* turn it off again for the other tests */
  const off = await A("mfa.disable", { password: PW, code: en.body.recovery[1] });
  assert.equal(off.status, 200, JSON.stringify(off.body));
  cookie = ck(off.headers);
});

test("mfa: a forged or expired ticket is refused, and codes are throttled", async () => {
  assert.equal((await call(admin, { body: { action: "mfa.verify", code: "123456" }, headers: { cookie: "cv_mfa=abc.def" }, ip: "10.2.2.1" })).status, 401);
  let last;
  for (let i = 0; i < 8; i++) last = await call(admin, { body: { action: "mfa.verify", code: "123456" }, ip: "10.2.2.2" });
  assert.equal(last.status, 429);
});

test("totp: RFC 6238 test vector and clock drift window", () => {
  /* RFC 6238 appendix B, SHA-1 key "12345678901234567890", T = 59 s -> 94287082 (8 digits) -> 287082 (6) */
  const secret = totp.b32encode(Buffer.from("12345678901234567890"));
  assert.equal(totp.code(secret, Math.floor(59 / 30)), "287082");
  const t = totp.step(1111111109 * 1000);
  assert.equal(totp.code(secret, t), "081804");
  assert.equal(totp.check(secret, "081804", -1, 1111111109 * 1000), t);
  assert.equal(totp.check(secret, "081804", t, 1111111109 * 1000), -1, "a used step is refused");
  assert.equal(totp.check(secret, "abcdef"), -1);
  assert.equal(totp.open(totp.seal("SECRET", "k"), "k"), "SECRET");
  assert.throws(() => totp.open(totp.seal("SECRET", "k"), "other"));
});

test("files: signed links work only while genuine, current, public and unexpired; admin needs the cookie", async () => {
  const id = (await A("creds.import", { program: "SECTWO", rows: [{ name: "File Person", score: 80 }] })).body.created[0].id;
  const url = `${BLOB}/${id}-a1.pdf`;
  await A("files.attach", { pairs: [{ id, file: url }] });
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
  const deps = { read: async () => ({ bytes: pdf, type: "application/pdf" }) };
  const link = (await call(verify, { method: "GET", query: { id } })).body.credential.file;
  const q = Object.fromEntries(new URL(link, "https://x").searchParams);
  const n = `${id}.pdf`;
  const ok = await get(file, { n, ...q }, { deps });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers["content-type"], "application/pdf");
  assert.match(ok.headers["cache-control"], /no-store/);
  assert.equal((await get(file, { n, e: q.e, s: "forged" }, { deps })).status, 403, "forged signature");
  assert.equal((await get(file, { n, e: String(Math.floor(Date.now() / 1000) - 5), s: q.s }, { deps })).status, 403, "expired");
  assert.equal((await get(file, { n }, { deps })).status, 403, "no signature");
  assert.equal((await get(file, { n: "../../etc/passwd", e: q.e, s: q.s }, { deps })).status, 400, "path tricks");
  /* hiding the file changes the record's version: the old link dies, and no new one is handed out */
  await A("cred.update", { id, patch: { showFile: false } });
  assert.equal((await get(file, { n, ...q }, { deps })).status, 403);
  assert.equal((await call(verify, { method: "GET", query: { id } })).body.credential.file, "");
  assert.equal((await get(file, { n, admin: "1" }, { deps })).status, 403, "admin=1 without the cookie");
  assert.equal((await get(file, { n, admin: "1" }, { deps, headers: { cookie: `cv_admin=${encodeURIComponent(cookie)}` } })).status, 200, "the admin can still open it");
  /* revoked: no link, no file */
  await A("cred.update", { id, patch: { showFile: true } });
  await A("cred.revoke", { id, reason: "test" });
  assert.equal((await call(verify, { method: "GET", query: { id } })).body.credential.file, "");
});

test("upload checks: structure is inspected; only a clean scan result releases a file", async () => {
  const good = Buffer.from("%PDF-1.7\n1 0 obj<</Type/Catalog>>endobj\n%%EOF");
  assert.equal(files.inspect(good, "pdf"), "");
  assert.equal(files.inspect(Buffer.from("%PDF-1.7 /OpenAction<</S/JavaScript/JS(app.alert(1))>> %%EOF"), "pdf"), "pdf-active-content");
  assert.equal(files.inspect(Buffer.from("%PDF-1.7 /J#61vaScript %%EOF"), "pdf"), "pdf-active-content", "hex-escaped names are decoded");
  assert.equal(files.inspect(Buffer.from("%PDF-1.7 /Launch %%EOF"), "pdf"), "pdf-active-content");
  assert.equal(files.inspect(Buffer.from("%PDF-1.7 no end"), "pdf"), "pdf-truncated");
  assert.equal(files.inspect(Buffer.from("MZ\x90\x00 this is an exe"), "pdf"), "unknown-type");
  assert.equal(files.inspect(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]), "pdf"), "type-mismatch");
  const q = "https://sectwo.public.blob.vercel-storage.com/quarantine/certs/SECTWO/SECTWO-AAAA-AAAA-x1.pdf";
  const read = async () => ({ bytes: good });
  let stored = null;
  const put = async (path) => { stored = path; return { url: `https://sectwo.public.blob.vercel-storage.com/${path.replace(".pdf", "-zz.pdf")}` }; };
  const answer = (j, status = 200) => async () => ({ ok: status === 200, status, json: async () => j });
  assert.equal((await files.release(q, { read, put, key: "" })).reason, "scan-unavailable", "no key: stays in quarantine");
  assert.equal((await files.release(q, { read, put, key: "k", fetch: answer({ CleanResult: false, FoundViruses: [{ VirusName: "EICAR" }] }) })).reason, "scan-infected");
  assert.equal((await files.release(q, { read, put, key: "k", fetch: answer({}, 500) })).reason, "scan-http-500");
  assert.equal((await files.release(q, { read, put, key: "k", fetch: answer({ something: 1 }) })).reason, "scan-inconclusive");
  const slow = () => new Promise((_, no) => setTimeout(() => no(Object.assign(new Error("t"), { name: "AbortError" })), 30));
  assert.equal((await files.release(q, { read, put, key: "k", fetch: slow, timeout: 10 })).reason, "scan-timeout");
  assert.equal(stored, null, "nothing was released so far");
  const clean = await files.release(q, { read, put, key: "k", fetch: answer({ CleanResult: true }) });
  assert.equal(clean.ok, true);
  assert.equal(stored, "certs/SECTWO/SECTWO-AAAA-AAAA.pdf");
  assert.equal(clean.sha256, canon.sha256(good));
  /* quarantine files can never be attached directly */
  const id = (await A("creds.import", { program: "SECTWO", rows: [{ name: "Quarantine Person", score: 70 }] })).body.created[0].id;
  assert.equal((await A("files.attach", { pairs: [{ id, file: q }] })).body.attached, 0);
  assert.equal((await A("cred.update", { id, patch: { file: q } })).status, 400);
});

test("credential ids: CSPRNG by default, format and check character intact, deterministic rand still possible", () => {
  const seen = new Set();
  for (let i = 0; i < 5000; i++) {
    const id = idm.makeId("SECTWO");
    assert.equal(idm.validate(id), "ok", id);
    seen.add(id);
  }
  assert.equal(seen.size, 5000, "no collisions in 5000");
  let k = 0; const fixed = () => [0.1, 0.5, 0.9, 0.3, 0.7, 0.2, 0.8][k++ % 7];
  const a = idm.makeId("SECTWO", fixed); k = 0;
  assert.equal(idm.makeId("SECTWO", fixed), a, "a test rand gives a fixed id");
  const r = idm.secureRand();
  assert.ok(r >= 0 && r < 1);
});

/* a small seeded fuzzer: odd JSON shapes, unicode, huge strings, wrong types */
function* fuzz(seed, n) {
  let x = seed;
  const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
  const atoms = [null, true, 0, -1, 1e308, NaN, "", "A".repeat(5000), "\u0000\u202e\ud83d\ude00", "../../etc/passwd", "<script>alert(1)</script>", "=HYPERLINK(\"x\")", "WELLOPS-0X96-QHAW", [], {}, [1, [2, [3]]], { __proto__: { admin: true } }];
  const val = (d = 0) => { const r = rnd(); if (d > 2 || r < 0.6) return atoms[Math.floor(rnd() * atoms.length)]; if (r < 0.8) return [val(d + 1), val(d + 1)]; return { a: val(d + 1), id: val(d + 1), action: val(d + 1) }; };
  for (let i = 0; i < n; i++) yield val();
}

test("fuzz: malformed bodies and queries never crash or leak internals", async () => {
  const leak = /(\bat \w+ \(|node_modules|\/home\/|process\.env|REDIS|TOKEN)/;
  for (const v of fuzz(7, 120)) {
    for (const h of [admin, feedback]) {
      const r = await call(h, { body: typeof v === "object" && v !== null && !Array.isArray(v) ? v : JSON.stringify(v), headers: { cookie: `cv_admin=${encodeURIComponent(cookie)}` }, ip: "10.4.0.1" });
      assert.ok(r.status < 500 || r.status === 503, `status ${r.status} for ${JSON.stringify(v)?.slice(0, 80)}`);
      assert.ok(!leak.test(JSON.stringify(r.body ?? "")), "no internals in errors");
    }
    const q = await call(verify, { method: "GET", query: { id: v }, ip: "10.4.0.2" });
    assert.ok(q.status < 500, `verify ${q.status}`);
  }
  for (const action of ["cred.update", "creds.import", "files.attach", "feedback.delete", "creds.delete", "program.save"]) {
    for (const v of fuzz(action.length, 20)) {
      const r = await A(action, { id: v, ids: v, rows: v, pairs: v, patch: v, program: v }, { ip: "10.4.0.3" });
      assert.ok(r.status < 500, `${action} -> ${r.status} ${JSON.stringify(r.body)}`);
    }
  }
  const big = await call(admin, { body: JSON.stringify({ action: "programs", x: "y".repeat(3 * 1024 * 1024) }) });
  assert.equal(big.status, 400, "oversized body refused");
});

test("backup: snapshot carries file checksums and an integrity hash; a changed backup is refused", async () => {
  const snap = await backupMod.snapshot(store);
  assert.equal(snap.version, 2);
  assert.equal(snap.integrity, canon.digest(snap));
  assert.ok(Array.isArray(snap.files));
  assert.doesNotThrow(() => restoreCore.checkBackup(snap));
  const bad = structuredClone(snap); bad.creds[0].name = "Tampered";
  assert.throws(() => restoreCore.checkBackup(bad), /checksum/);
  /* the admin download is the same snapshot */
  const r = await A("backup");
  assert.equal(r.body.integrity, canon.digest(r.body));
});

test("cache: private answers are no-store", async () => {
  const r = await A("programs");
  assert.match(r.headers["cache-control"], /no-store/);
  assert.equal(r.headers.pragma, "no-cache");
  const v = await call(verify, { method: "GET", query: { id: "WELLOPS-0X96-QHAW" } });
  assert.match(v.headers["cache-control"], /no-store/);
});
