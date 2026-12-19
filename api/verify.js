// GET /api/verify?id=ETAP26-XXXX-XXXX -> { credential, program, views, sample? }   (404 when unknown)
// GET /api/verify?programs=1          -> { programs: [...] }  (public list for the home page)
import { redis, K, DEMO_PROGS, DEMO_CREDS, pub } from "./_lib.js";
import { normalize, validate, tierOf } from "../src/core/id.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const live = !!redis && (await redis.hlen(K.cred)) > 0;
    if (req.query.programs) {
      const liveP = !!redis && (await redis.hlen(K.prog)) > 0;
      const progs = liveP ? Object.values((await redis.hgetall(K.prog)) || {}) : Object.values(DEMO_PROGS);
      const counts = {};
      const list = liveP ? Object.values((await redis.hgetall(K.cred)) || {}) : Object.values(DEMO_CREDS);
      const totals = { issued: 0, excellence: 0 };
      for (const c of list) if (!c.revoked) { counts[c.program] = (counts[c.program] || 0) + 1; totals.issued++; if (tierOf(c.score) === "excellence") totals.excellence++; }
      return res.status(200).json({ sample: !liveP, samples: liveP ? [] : Object.keys(DEMO_CREDS), totals, programs: progs.map((p) => ({ ...p, issued: counts[p.id] || 0 })).sort((a, b) => String(b.end).localeCompare(String(a.end))) });
    }
    const id = normalize(req.query.id);
    const v = validate(id);
    if (v !== "ok") return res.status(400).json({ error: v, id });
    let c, p, views = 0;
    if (live) {
      c = await redis.hget(K.cred, id);
      if (c) { p = await redis.hget(K.prog, c.program); views = await redis.hincrby(K.views, id, 1); }
    } else {
      c = DEMO_CREDS[id]; p = c && DEMO_PROGS[c.program]; views = c ? 1 : 0;
    }
    if (!c) return res.status(404).json({ error: "notfound", id });
    return res.status(200).json({ sample: !live, credential: pub(c), program: p || null, views });
  } catch (e) {
    return res.status(500).json({ error: "server", detail: String(e.message || e) });
  }
}
