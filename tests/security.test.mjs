// Security behaviour of the private endpoints: origin gate and preflight, no-store, the HttpOnly session cookie,
// logout, malformed bodies and the login throttle. In-memory store, synthetic secrets, no network.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { memoryRedis, call } from "./_store.mjs";

globalThis.__CV_REDIS = memoryRedis();
process.env.ADMIN_SETUP_SECRET = "security-setup-secret";
let admin, feedback, verify, cookie;
const C = (h) => decodeURIComponent(/cv_admin=([^;]*)/.exec(String(h["set-cookie"]))[1]);

before(async () => {
  ({ default: admin } = await import("../api/admin.js"));
  ({ default: feedback } = await import("../api/feedback.js"));
  ({ default: verify } = await import("../api/verify.js"));
  const s = await call(admin, { body: { action: "setup", password: "security-password-1", setupSecret: "security-setup-secret", remember: false } });
  assert.equal(s.status, 200);
  cookie = C(s.headers);
});

test("session: HttpOnly Secure SameSite=Strict cookie, short TTL without remember, never in the body", async () => {
  const s = await call(admin, { body: { action: "login", password: "security-password-1", remember: false }, ip: "10.1.0.1" });
  assert.equal(s.status, 200);
  assert.equal(s.body.token, undefined);
  const h = String(s.headers["set-cookie"]);
  for (const part of ["HttpOnly", "Secure", "SameSite=Strict", "Path=/", "Max-Age=43200"]) assert.ok(h.includes(part), part);
  assert.match(s.headers["cache-control"], /no-store/);
  assert.equal(s.headers.pragma, "no-cache");
});

test("session: the cookie alone signs a request in; status reports it; logout clears it", async () => {
  const p = await call(admin, { body: { action: "programs" }, headers: { cookie: `cv_admin=${encodeURIComponent(cookie)}` } });
  assert.equal(p.status, 200);
  const st = await call(admin, { body: { action: "status" }, headers: { cookie: `cv_admin=${encodeURIComponent(cookie)}` } });
  assert.equal(st.body.signed, true);
  const out = await call(admin, { body: { action: "logout" } });
  assert.match(String(out.headers["set-cookie"]), /cv_admin=; Path=\/; Max-Age=0/);
  const bad = await call(admin, { body: { action: "programs" }, headers: { cookie: "cv_admin=forged.token" } });
  assert.equal(bad.status, 401);
});

test("cors: a foreign origin gets 403 (preflight too), our own origin a 204 preflight, never *", async () => {
  for (const h of [admin, feedback]) {
    const evil = await call(h, { body: {}, headers: { origin: "https://evil.example" } });
    assert.equal(evil.status, 403);
    const pre = await call(h, { method: "OPTIONS", headers: { origin: "https://evil.example" } });
    assert.equal(pre.status, 403);
    const ok = await call(h, { method: "OPTIONS", headers: { origin: "https://credentials-registry.vercel.app" } });
    assert.equal(ok.status, 204);
    assert.equal(ok.headers["access-control-allow-origin"], "https://credentials-registry.vercel.app");
  }
  const same = await call(admin, { body: { action: "status" }, headers: { origin: "https://localhost" } });
  assert.equal(same.status, 200);
});

test("input: unreadable bodies and odd ids are clean 400s with no internals", async () => {
  const a = await call(admin, { body: "{not json" });
  assert.equal(a.status, 400);
  assert.deepEqual(Object.keys(a.body), ["error"]);
  const f = await call(feedback, { body: "[1,2" });
  assert.equal(f.status, 400);
  const v = await call(verify, { method: "GET", query: { id: "X".repeat(500) } });
  assert.equal(v.status, 400);
  const m = await call(verify, { method: "POST", query: {} });
  assert.equal(m.status, 405);
});

test("brute force: wrong passwords from one address hit 429", async () => {
  let last;
  for (let i = 0; i < 10; i++) last = await call(admin, { body: { action: "login", password: "wrong-" + i }, ip: "10.9.9.9" });
  assert.equal(last.status, 429);
});
