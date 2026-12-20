// GET /api/verify?id=WELLOPS-XXXX-XXXX -> { credential, program, views, sample } or { error: format|typo|notfound }  (429 too many)
// GET /api/verify?programs=1          -> { programs, totals, sample, samples }    (cached at the edge for a minute)
import { ipOf, limited } from "./_lib.js";
import { lookup, programList } from "./_registry.js";

export default async function handler(req, res) {
  try {
    if (req.query.programs) {
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
      return res.status(200).json(await programList());
    }
    res.setHeader("Cache-Control", "no-store");
    const ip = ipOf(req);
    if (await limited("verify", ip, 30, 60)) { res.setHeader("Retry-After", "60"); return res.status(429).json({ error: "busy" }); }
    const r = await lookup(req.query.id, { count: true, ip });
    /* an unknown or mistyped code is an answer, not a failure: 200 with { error } keeps the visitor's console clean */
    const { status, ...out } = r;
    return res.status(status === 404 || status === 400 ? 200 : status).json(out);
  } catch (e) {
    console.error("verify", e);
    res.setHeader("Cache-Control", "no-store");
    return res.status(500).json({ error: "server" });
  }
}
