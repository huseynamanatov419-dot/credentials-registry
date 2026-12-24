// GET /f/<ID>.<ext>?e=&s=   (rewritten to /api/file?n=<ID>.<ext>&e=&s=)
// The only way a certificate file leaves storage. The public needs a fresh signed link (from /api/verify) and
// gets a file only while the credential is not revoked and its file is not hidden (showFile). The signed-in
// admin (session cookie) may open any file with ?admin=1. The storage URL itself is never shown to anyone.
import { redis, K, ipOf, limited, authed, cookieToken, noStore, mac, macEq } from "./_lib.js";
import { readFile, linkOk, TYPES } from "./_files.js";
import { normalize } from "../src/core/id.js";

export default async function handler(req, res, deps = {}) {
  noStore(res);
  res.setHeader("X-Content-Type-Options", "nosniff");
  const fail = (code, msg) => res.status(code).json({ error: msg });
  if (req.method !== "GET" && req.method !== "HEAD") { res.setHeader("Allow", "GET"); return fail(405, "method"); }
  try {
    if (await limited("file", ipOf(req), 60, 60)) { res.setHeader("Retry-After", "60"); return fail(429, "busy"); }
    const n = String(Array.isArray(req.query.n) ? req.query.n[0] : req.query.n || "");
    const m = /^([A-Za-z0-9-]{6,40})\.(pdf|png|jpg)$/.exec(n);
    if (!m) return fail(400, "format");
    if (!redis) return fail(404, "notfound");
    const c = await redis.hget(K.cred, normalize(m[1]));
    if (!c || !c.file) return fail(404, "notfound");
    const admin = req.query.admin === "1" && (await authed(cookieToken(req)));
    /* the scheduled backup's own links (k=b), signed by /api/backup for 30 minutes */
    const exp = Number(req.query.e), now = Math.floor(Date.now() / 1000);
    const backup = req.query.k === "b" && Number.isInteger(exp) && exp >= now && exp <= now + 1800 && macEq(req.query.s, await mac(`backup|${c.id}|${c.v || 1}|${exp}`));
    if (!admin && !backup) {
      /* the link must be genuine and current, and the file must still be public */
      if (!(await linkOk(c, req.query.e, req.query.s))) return fail(403, "expired");
      if (c.revoked || c.showFile === false) return fail(404, "notfound");
    }
    const { bytes } = await readFile(c.file, deps);
    const ext = m[2];
    res.setHeader("Content-Type", TYPES[ext]);
    res.setHeader("Content-Length", String(bytes.length));
    res.setHeader("Content-Disposition", `inline; filename="${c.id}.${ext}"`);
    /* the file may be framed by this site only */
    res.setHeader("Content-Security-Policy", "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; frame-ancestors 'self'");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    return res.status(200).end(req.method === "HEAD" ? undefined : bytes);
  } catch (e) {
    console.error("file", e?.message || e);
    return fail(e?.message === "missing" || e?.message === "not-ours" ? 404 : 500, e?.message === "missing" ? "notfound" : "server");
  }
}
