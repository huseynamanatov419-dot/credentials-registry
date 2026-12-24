// GET /api/verify?id=WELLOPS-XXXX-XXXX -> { credential, program, views, sample } or { error: format|typo|notfound }  (429 too many)
// GET /api/verify?programs=1          -> { programs, totals, sample, samples }    (cached at the edge for a minute)
import { ipOf, limited } from "./_lib.js";
import { lookup, programList } from "./_registry.js";

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") { res.setHeader("Allow", "GET"); return res.status(405).json({ error: "method" }); }
  try {
    if (req.query.programs) {
      /* edge-cached for a minute, so only cache misses reach here; bounded all the same */
      if (await limited("programs", ipOf(req), 120, 60)) { res.setHeader("Retry-After", "60"); res.setHeader("Cache-Control", "no-store"); return res.status(429).json({ error: "busy" }); }
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
      return res.status(200).json(await programList());
    }
    res.setHeader("Cache-Control", "no-store");
    const ip = ipOf(req);
    if (await limited("verify", ip, 40, 60)) { res.setHeader("Retry-After", "60"); return res.status(429).json({ error: "busy" }); }
    /* one id, a string of sane length: anything else is a malformed request */
    const raw = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
    if (raw != null && (typeof raw !== "string" || raw.length > 64)) return res.status(400).json({ error: "format" });
    const r = await lookup(raw, { count: true, ip });
    /* an unknown or mistyped code is an answer, not a failure: 200 with { error } keeps the visitor's console clean */
    const { status, ...out } = r;
    return res.status(status === 404 || status === 400 ? 200 : status).json(out);
  } catch (e) {
    console.error("verify", e);
    res.setHeader("Cache-Control", "no-store");
    return res.status(500).json({ error: "server" });
  }
}
