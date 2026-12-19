// Shared by the API functions.
// Storage: Upstash Redis (Vercel -> Storage -> connect the existing Upstash store to this project; every key starts with "cv:").
// Files: Vercel Blob (connect the Blob store; certificate PDFs go under certs/).
// Until a store is connected the site runs on the sample records below, so every page can be seen working.
import crypto from "node:crypto";
import { Redis } from "@upstash/redis";
import { tierOf } from "../src/core/id.js";

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || process.env.STORAGE_KV_REST_API_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || process.env.STORAGE_KV_REST_API_TOKEN;
export const redis = globalThis.__CV_REDIS || (url && token ? new Redis({ url, token }) : null); // __CV_REDIS: local test store only

export const K = { prog: "cv:prog", cred: "cv:cred", views: "cv:views", admin: "cv:admin", secret: "cv:secret" };

/* ───── sample data (shown only while no store is connected, and marked "sample" everywhere) ───── */
export const DEMO_PROGS = {
  ETAP26: {
    id: "ETAP26", title: "ETAP Power System Analysis & Simulation", org: "IEEE ASOIU Student Branch", team: "Energy Electronics",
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
