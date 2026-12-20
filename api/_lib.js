// Shared by the API functions.
// Storage: Upstash Redis (Vercel -> Storage -> connect the existing Upstash store to this project; every key starts with "cv:").
// Files: Vercel Blob (connect the Blob store; certificate PDFs go under certs/).
// Until a store is connected the site runs on the sample records below, so every page can be seen working.
import crypto from "node:crypto";
import { Redis } from "@upstash/redis";
import { tierOf } from "../src/core/id.js";

const E = process.env;
/* the registry's own database (env prefix REGISTRY_), and the older shared one it moved from */
const own = E.REGISTRY_KV_REST_API_URL && E.REGISTRY_KV_REST_API_TOKEN ? new Redis({ url: E.REGISTRY_KV_REST_API_URL, token: E.REGISTRY_KV_REST_API_TOKEN }) : null;
const ou = E.KV_REST_API_URL || E.UPSTASH_REDIS_REST_URL || E.STORAGE_KV_REST_API_URL;
const ot = E.KV_REST_API_TOKEN || E.UPSTASH_REDIS_REST_TOKEN || E.STORAGE_KV_REST_API_TOKEN;
const shared = ou && ot ? new Redis({ url: ou, token: ot }) : null;
export const redis = globalThis.__CV_REDIS || own || shared; // __CV_REDIS: local test store only

/* one-time move from the shared database into the registry's own, while both are connected.
   Copies the registry keys (programs, credentials, views, admin password hash, signing secret) and marks it done. */
let moved = null;
export function ready() {
  if (!own || !shared || globalThis.__CV_REDIS) return Promise.resolve();
  return (moved ??= (async () => {
    if (await own.get("cv:migrated")) return;
    for (const k of ["cv:prog", "cv:cred", "cv:views"]) {
      const h = await shared.hgetall(k);
      if (h && Object.keys(h).length) await own.hset(k, h);
    }
    for (const k of ["cv:admin", "cv:secret"]) {
      const v = await shared.get(k);
      if (v != null && (await own.get(k)) == null) await own.set(k, v);
    }
    await own.set("cv:migrated", Date.now());
  })().catch((e) => { moved = null; console.error("migrate", e); }));
}
/* false while a move is pending: the password may not be set again on a half-moved store */
export const settled = async () => !own || !shared || globalThis.__CV_REDIS || !!(await own.get("cv:migrated"));

export const K = { prog: "cv:prog", cred: "cv:cred", views: "cv:views", admin: "cv:admin", secret: "cv:secret" };

/* the caller's address as Vercel's edge saw it (x-real-ip is set by Vercel, not by the client) */
export const ipOf = (req) => String(req.headers["x-real-ip"] || String(req.headers["x-forwarded-for"] || "").split(",")[0] || "local").trim().slice(0, 64);

/* fixed-window counter in the store, shared by every function instance; true = over the limit */
export async function limited(name, ip, max, windowSec) {
  if (!redis) return false;
  const key = `cv:rl:${name}:${crypto.createHash("sha256").update(ip).digest("hex").slice(0, 24)}`;
  const n = await redis.incr(key);
  if (n === 1) await redis.expire(key, windowSec);
  return n > max;
}

/* certificate files may only point into this project's own Blob store */
const storeId = (/^vercel_blob_rw_([A-Za-z0-9]+)_/.exec(process.env.BLOB_READ_WRITE_TOKEN || "") || [])[1];
export function ownBlob(u) {
  try {
    const x = new URL(String(u));
    if (x.protocol !== "https:" || !x.hostname.endsWith(".public.blob.vercel-storage.com")) return false;
    if (!/^\/certs\/[A-Z0-9]{2,12}\/[A-Z0-9-]{6,30}(-[A-Za-z0-9]+)?\.(pdf|png|jpe?g)$/i.test(x.pathname)) return false;
    return storeId ? x.hostname.split(".")[0] === storeId.toLowerCase() : true;
  } catch { return false; }
}

/* ───── sample data (shown only while no store is connected, and marked "sample" everywhere) ───── */
export const DEMO_PROGS = {
  ETAP26: {
    id: "ETAP26", title: "ETAP Power System Analysis & Simulation", org: "", team: "",
    start: "2027-02-07", end: "2027-03-14", sessions: 6, hours: 18, instructor: "Hüseyn Amanatov",
    summary: "Load flow, short-circuit, protection coordination and arc-flash studies on a real distribution network model in ETAP.",
    skills: ["Load flow", "Short-circuit (IEC 60909)", "Protection coordination", "Arc flash", "Motor starting", "Report writing"],
    quiz: "Final quiz · 40 questions · 60 minutes",
  },
};
export const DEMO_CREDS = {
  "ETAP26-0X96-QHAY": { id: "ETAP26-0X96-QHAY", program: "ETAP26", name: "Leyla Məmmədova", score: 96, issued: "2027-03-16" },
  "ETAP26-RRHN-MT7D": { id: "ETAP26-RRHN-MT7D", program: "ETAP26", name: "Murad Əliyev", score: 84, issued: "2027-03-16" },
  "ETAP26-BPP1-NEXA": { id: "ETAP26-BPP1-NEXA", program: "ETAP26", name: "Nigar Həsənli", score: 91, issued: "2027-03-16", revoked: true, reason: "Issued twice by mistake; replaced by a new credential." },
};
for (const c of Object.values(DEMO_CREDS)) c.tier = tierOf(c.score);

export const body = (req) => (typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {});
export const clean = (s, n = 200) => String(s ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

/* ───── admin password: scrypt hash in the store; sessions are HMAC-signed tokens (7 days) ───── */
export function hashPw(pw, salt = crypto.randomBytes(16).toString("hex")) {
  return { salt, hash: crypto.scryptSync(String(pw), salt, 64).toString("hex") };
}
export function pwOk(pw, rec) {
  if (!rec?.salt) return false;
  const a = Buffer.from(hashPw(pw, rec.salt).hash, "hex"), b = Buffer.from(rec.hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function secret() {
  let s = await redis.get(K.secret);
  if (!s) { await redis.set(K.secret, crypto.randomBytes(32).toString("hex"), { nx: true }); s = await redis.get(K.secret); }
  return s;
}
export async function sign(ver) {
  const p = Buffer.from(JSON.stringify({ exp: Date.now() + 7 * 864e5, v: ver })).toString("base64url");
  return p + "." + crypto.createHmac("sha256", await secret()).update(p).digest("base64url");
}
export async function authed(tok) {
  if (!redis || !tok || typeof tok !== "string") return false;
  const [p, sig] = tok.split(".");
  if (!p || !sig) return false;
  const want = crypto.createHmac("sha256", await secret()).update(p).digest("base64url");
  if (want.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(sig))) return false;
  try {
    const j = JSON.parse(Buffer.from(p, "base64url").toString());
    const rec = await redis.get(K.admin);
    return j.exp > Date.now() && rec && j.v === rec.ver;
  } catch { return false; }
}

/* the public view of a credential: never the e-mail */
export const pub = (c) => c && ({ id: c.id, program: c.program, name: c.name, score: c.score, tier: c.tier || tierOf(c.score), issued: c.issued, file: c.file || "", revoked: !!c.revoked, reason: c.revoked ? c.reason || "" : "" });
