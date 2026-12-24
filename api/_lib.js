// Shared by the API functions.
// Storage: Upstash Redis (Vercel -> Storage -> connect the existing Upstash store to this project; every key starts with "cv:").
// Files: Vercel Blob (connect the Blob store; certificate PDFs go under certs/).
// Until a store is connected the site runs on the sample records below, so every page can be seen working.
import crypto from "node:crypto";
import { Redis } from "@upstash/redis";
import { tierOf } from "../src/core/id.js";
import { CATALOGUE, ORG } from "../src/content/programs.js";

const E = process.env;
/* the registry's own database (env prefix REGISTRY_), and the older shared one it moved from */
const own = E.REGISTRY_KV_REST_API_URL && E.REGISTRY_KV_REST_API_TOKEN ? new Redis({ url: E.REGISTRY_KV_REST_API_URL, token: E.REGISTRY_KV_REST_API_TOKEN }) : null;
const ou = E.KV_REST_API_URL || E.UPSTASH_REDIS_REST_URL || E.STORAGE_KV_REST_API_URL;
const ot = E.KV_REST_API_TOKEN || E.UPSTASH_REDIS_REST_TOKEN || E.STORAGE_KV_REST_API_TOKEN;
const shared = ou && ot ? new Redis({ url: ou, token: ot }) : null;
export const redis = globalThis.__CV_REDIS || own || shared; // __CV_REDIS: local test store only

/* one-time move from the shared database into the registry's own, while both are connected.
   Copies every registry key: programs, credentials, views (hashes), feedback (hash), hidden programs (set),
   the audit log (list), the admin password hash and the signing secret, and marks it done.
   Step 2 (cv:migrated2) brings over the keys added after the first move on stores that had already moved. */
let moved = null;
export function ready() {
  if (!own || !shared || globalThis.__CV_REDIS) return Promise.resolve();
  return (moved ??= (async () => {
    if (!(await own.get("cv:migrated"))) {
      for (const k of ["cv:prog", "cv:cred", "cv:views"]) {
        const h = await shared.hgetall(k);
        if (h && Object.keys(h).length) await own.hset(k, h);
      }
      for (const k of ["cv:admin", "cv:secret"]) {
        const v = await shared.get(k);
        if (v != null && (await own.get(k)) == null) await own.set(k, v);
      }
      await own.set("cv:migrated", Date.now());
    }
    if (await own.get("cv:migrated2")) return;
    /* feedback: add the messages the new store lacks (never overwrite one already there) */
    const fb = (await shared.hgetall("cv:feedback")) || {}, have = (await own.hgetall("cv:feedback")) || {};
    const add = Object.fromEntries(Object.entries(fb).filter(([id]) => !(id in have)));
    if (Object.keys(add).length) await own.hset("cv:feedback", add);
    for (const k of ["cv:hidden_programs", "cv:orphan_blobs"]) {
      const m = (await shared.smembers(k)) || [];
      if (m.length) await own.sadd(k, ...m);
    }
    /* the audit log: both histories, newest first, the last 200 */
    const parse = (x) => (typeof x === "string" ? JSON.parse(x) : x);
    const old = ((await shared.lrange("cv:audit", 0, -1)) || []).map(parse);
    if (old.length) {
      const mine = ((await own.lrange("cv:audit", 0, -1)) || []).map(parse);
      const key = (e) => `${e.at}|${e.action}|${e.target}`, seen = new Set();
      const all = [...mine, ...old].filter((e) => !seen.has(key(e)) && seen.add(key(e))).sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, 200);
      await own.del("cv:audit");
      if (all.length) await own.rpush("cv:audit", ...all);
    }
    await own.set("cv:migrated2", Date.now());
  })().catch((e) => { moved = null; console.error("migrate", e); }));
}
/* false while a move is pending: the password may not be set again on a half-moved store */
export const settled = async () => !own || !shared || globalThis.__CV_REDIS || !!(await own.get("cv:migrated"));

export const K = { prog: "cv:prog", cred: "cv:cred", views: "cv:views", admin: "cv:admin", secret: "cv:secret", feedback: "cv:feedback", hidden: "cv:hidden_programs", audit: "cv:audit", orphans: "cv:orphan_blobs", filesha: "cv:filesha" };

/* the caller's address. Trusted proxy: Vercel's edge sets x-real-ip (and x-vercel-forwarded-for) itself and
   overwrites anything a client sends, so only those two are read; x-forwarded-for is never trusted. */
export const ipOf = (req) => String(req.headers["x-real-ip"] || String(req.headers["x-vercel-forwarded-for"] || "").split(",")[0] || "local").trim().slice(0, 64);

/* fixed-window counter in the store, shared by every function instance; true = over the limit.
   strict: for sign-in, MFA, uploads and admin changes the limit must hold, so without a store the answer is
   "over the limit" (fail closed); a store error is thrown and the caller answers 500, never "allowed". */
export async function limited(name, ip, max, windowSec, { strict = false } = {}) {
  if (!redis) return strict;
  const key = `cv:rl:${name}:${crypto.createHash("sha256").update(String(ip)).digest("hex").slice(0, 24)}`;
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, windowSec);
  if (n === max + 1) console.warn(`rate-limit ${name} reached by ${key.slice(-8)}`); /* hashed address only */
  return n > max;
}

/* certificate files may only point into this project's own Blob stores: the public one (older files) and, once
   connected, the private one (BLOB_PRIVATE_READ_WRITE_TOKEN), where every new file goes */
const sid = (t) => ((/^vercel_blob_rw_([A-Za-z0-9]+)_/.exec(t || "") || [])[1] || "").toLowerCase();
export const STORE = { pub: sid(process.env.BLOB_READ_WRITE_TOKEN), priv: sid(process.env.BLOB_PRIVATE_READ_WRITE_TOKEN) };
const CERT = /^\/certs\/[A-Z0-9]{2,12}\/[A-Z0-9-]{6,30}(-[A-Za-z0-9]+)?\.(pdf|png|jpe?g)$/i;
const QUAR = /^\/quarantine\/certs\/[A-Z0-9]{2,12}\/[A-Z0-9-]{6,30}(-[A-Za-z0-9]+)?\.(pdf|png|jpe?g)$/i;
/* which of our stores a URL is in: "pub", "priv" or "" (not ours) */
export function storeOf(u) {
  try {
    const x = new URL(String(u));
    if (x.protocol !== "https:" || !x.hostname.endsWith(".blob.vercel-storage.com")) return "";
    const id = x.hostname.split(".")[0], kind = x.hostname.split(".")[1];
    if (STORE.priv && id === STORE.priv) return "priv";
    if (kind === "public" && (!STORE.pub || id === STORE.pub)) return "pub";
    return "";
  } catch { return ""; }
}
export function ownBlob(u) {
  try { return !!storeOf(u) && CERT.test(new URL(String(u)).pathname); } catch { return false; }
}
export function ownQuarantine(u) {
  try { return !!storeOf(u) && QUAR.test(new URL(String(u)).pathname); } catch { return false; }
}

/* ───── sample data (shown only while no store is connected, and marked "sample" everywhere) ───── */
export const DEMO_PROGS = Object.fromEntries(CATALOGUE.map((p) => [p.id, {
  id: p.id, title: p.title, org: ORG, team: "", start: "", end: "", sessions: 0, hours: 0, instructor: "", summary: p.summary, skills: [], quiz: "",
}]));
export const DEMO_CREDS = {
  "WELLOPS-0X96-QHAW": { id: "WELLOPS-0X96-QHAW", program: "WELLOPS", name: "Leyla Mammadova", score: 96, issued: "2026-12-14" },
  "ROBOTICS-0E91-VDGM": { id: "ROBOTICS-0E91-VDGM", program: "ROBOTICS", name: "Murad Aliyev", score: 84, issued: "2026-12-14" },
  "AGENTIC-BPP1-NEX1": { id: "AGENTIC-BPP1-NEX1", program: "AGENTIC", name: "Nigar Hasanli", score: 91, issued: "2026-12-14", revoked: true, reasonPublic: true, reason: "Issued twice by mistake; replaced by a new credential." },
};
for (const c of Object.values(DEMO_CREDS)) c.tier = tierOf(c.score);

export const body = (req) => (typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {});
// eslint-disable-next-line no-control-regex -- stripping control characters is the point
export const clean = (s, n = 200) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

/* ───── admin password: scrypt hash in the store; sessions are HMAC-signed tokens (7 days, or 12 hours
   without "remember me"), carried in an HttpOnly cookie ───── */
export function hashPw(pw, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(String(pw), salt, 64).toString("hex") };
}
export function pwOk(pw, rec) {
  if (!rec?.salt) return false;
  const a = Buffer.from(hashPw(pw, rec.salt).hash, "hex"), b = Buffer.from(rec.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export async function secret() {
  let s = await redis.get(K.secret);
  if (!s) { await redis.set(K.secret, crypto.randomBytes(32).toString("hex"), { nx: true }); s = await redis.get(K.secret); }
  return s;
}
/* every session has a random id kept in the store for its lifetime: logout deletes it, so a copied cookie stops
   working at once; a password or MFA change bumps the version and ends every other session */
export async function sign(ver, remember = true) {
  const ttl = remember ? 7 * 864e5 : 12 * 36e5, s = crypto.randomBytes(18).toString("base64url");
  await redis.set(`cv:sess:${s}`, 1, { ex: Math.ceil(ttl / 1000) });
  const p = Buffer.from(JSON.stringify({ exp: Date.now() + ttl, v: ver, r: remember ? 1 : 0, s })).toString("base64url");
  return p + "." + crypto.createHmac("sha256", await secret()).update(p).digest("base64url");
}
export async function endSession(tok) {
  try { const j = JSON.parse(Buffer.from(String(tok).split(".")[0], "base64url").toString()); if (j.s) await redis.del(`cv:sess:${j.s}`); } catch { /* not a token */ }
}
/* HMAC of any short text with the store's secret (signed download links, MFA tickets) */
export async function mac(text) { return crypto.createHmac("sha256", await secret()).update(String(text)).digest("base64url"); }
export const macEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
export async function authed(tok) {
  if (!redis || !tok || typeof tok !== "string") return false;
  const [p, sig] = tok.split(".");
  if (!p || !sig) return false;
  const want = crypto.createHmac("sha256", await secret()).update(p).digest("base64url");
  if (want.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(sig))) return false;
  try {
    const j = JSON.parse(Buffer.from(p, "base64url").toString());
    if (!(j.exp > Date.now()) || !j.s || !(await redis.get(`cv:sess:${j.s}`))) return false;
    const rec = await redis.get(K.admin);
    return !!rec && j.v === rec.ver;
  } catch { return false; }
}

/* the public view of a credential: never the e-mail; the grade only where showGrade is on (new credentials:
   off unless ticked; records made before that switch had no flag and keep showing it); the original file
   unless showFile is off; a revocation reason only if the admin chose to publish it (reasonPublic, default off) */
export const pub = (c) => c && ({
  id: c.id, program: c.program, name: c.name, issued: c.issued, v: c.v || 1,
  /* never the storage URL: lookup() swaps this for a short-lived signed /f/ link, and only while the file is public
     and the credential is not revoked */
  file: "", hasFile: !!c.file && c.showFile !== false && !c.revoked,
  /* a hidden grade hides the tier too: "excellence" alone would tell the world the score was 90 or more */
  ...(c.showGrade === false ? { gradeHidden: true, tier: "verified" } : { score: c.score, tier: c.tier || tierOf(c.score) }),
  revoked: !!c.revoked, reason: c.revoked && c.reasonPublic ? c.reason || "" : "",
});

/* ───── request hygiene shared by the private endpoints (admin, upload, feedback) ───── */

/* nothing private may be kept by a browser, proxy or CDN */
export function noStore(res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
}

/* origins allowed to call the private endpoints: the page's own host, production, this project's Vercel
   previews, and localhost only outside production. Requests with no Origin header (same-origin GETs, server
   to server, tests) are allowed; the session cookie is SameSite=Strict, so a cross-site page cannot ride it. */
const PROD = ["https://credentials-registry.vercel.app"];
const PREVIEW = /^https:\/\/credentials-registry(-[a-z0-9-]+)?-huseyn-amanatov\.vercel\.app$/;
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;
export function originOk(req) {
  const o = req.headers.origin;
  if (!o) return true;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (host && o === `https://${host}`) return true;
  if (PROD.includes(o) || PREVIEW.test(o)) return true;
  return process.env.VERCEL_ENV !== "production" && LOCAL.test(o);
}

/* CORS + method gate for a private endpoint. Returns true when the handler should stop (answer already sent).
   A disallowed origin gets 403 (preflight included); an allowed preflight gets 204. Never "*". */
export function gate(req, res, methods = ["POST"]) {
  noStore(res);
  res.setHeader("Vary", "Origin");
  const o = req.headers.origin;
  if (!originOk(req)) { res.status(403).json({ error: "origin" }); return true; }
  if (o) { res.setHeader("Access-Control-Allow-Origin", o); res.setHeader("Access-Control-Allow-Credentials", "true"); }
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", methods.join(", "));
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, x-cv-csrf");
    res.setHeader("Access-Control-Max-Age", "600");
    res.status(204).end(); return true;
  }
  if (!methods.includes(req.method)) { res.setHeader("Allow", methods.join(", ")); res.status(405).json({ error: "method" }); return true; }
  return false;
}

/* a JSON body that cannot be read is the caller's mistake: 400, never a stack trace */
export const MAX_BODY = 2 * 1024 * 1024; /* 2 MB of JSON: a 2000-row import fits many times over */
export function readBody(req) {
  try {
    if (typeof req.body === "string" && req.body.length > MAX_BODY) return null;
    if (req.body && typeof req.body === "object" && JSON.stringify(req.body).length > MAX_BODY) return null;
    const b = body(req); return b && typeof b === "object" && !Array.isArray(b) ? b : null;
  } catch { return null; }
}

/* CSRF: on top of SameSite=Strict and the origin check, every admin change must carry a custom header. A
   cross-site form cannot set one, and a cross-site script would need a preflight, which gate() refuses. */
export const CSRF = "x-cv-csrf";
export const csrfOk = (req) => req.headers[CSRF] === "1";

/* ───── admin session cookie: HttpOnly, Secure, SameSite=Strict; the token never reaches page scripts ───── */
export const COOKIE = "cv_admin";
export const SESSION = { remember: 7 * 864e5, short: 12 * 36e5 };
export function cookieToken(req) {
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(String(req.headers.cookie || ""));
  return m ? decodeURIComponent(m[1]) : "";
}
/* several cookies in one answer (e.g. the MFA ticket cleared and the session set): Set-Cookie as a list */
export function addCookie(res, c) {
  const name = c.split("=")[0];
  res.__cookies = [...(res.__cookies || []).filter((x) => x.split("=")[0] !== name), c];
  res.setHeader("Set-Cookie", res.__cookies.length === 1 ? res.__cookies[0] : res.__cookies);
}
export function setSession(res, tok, ttl) {
  addCookie(res, `${COOKIE}=${encodeURIComponent(tok)}; Path=/; Max-Age=${Math.floor(ttl / 1000)}; HttpOnly; Secure; SameSite=Strict`);
}
export function clearSession(res) {
  addCookie(res, `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);
}
/* how long the session behind a valid token has to live (0 = invalid); used to keep "remember me" on renewal */
export function tokenTtl(tok) {
  try { const j = JSON.parse(Buffer.from(String(tok).split(".")[0], "base64url").toString()); return j.r ? SESSION.remember : SESSION.short; } catch { return SESSION.short; }
}
