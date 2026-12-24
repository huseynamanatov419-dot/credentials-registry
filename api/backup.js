// POST /api/backup   Authorization: Bearer <BACKUP_TOKEN>
// For the scheduled backup (.github/workflows/backup.yml → scripts/backup.mjs): the full snapshot, plus a
// 30-minute signed link per attached file so the backup holds the files themselves, not only their URLs.
// Off unless BACKUP_TOKEN (at least 32 characters) is set in Vercel. 10 calls an hour.
import crypto from "node:crypto";
import { redis, ready, ipOf, limited, noStore, mac } from "./_lib.js";
import { snapshot } from "./_backup.js";

export default async function handler(req, res) {
  noStore(res);
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method" }); }
  try {
    const want = process.env.BACKUP_TOKEN || "";
    if (want.length < 32) return res.status(404).json({ error: "off" });
    if (await limited("backup", ipOf(req), 10, 3600, { strict: true })) return res.status(429).json({ error: "busy" });
    const got = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const a = crypto.createHash("sha256").update(got).digest(), b = crypto.createHash("sha256").update(want).digest();
    if (!crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: "auth" });
    if (!redis) return res.status(503).json({ error: "store" });
    await ready();
    const snap = await snapshot(redis);
    const e = Math.floor(Date.now() / 1000) + 1800;
    const byId = Object.fromEntries(snap.creds.map((c) => [c.id, c]));
    const links = {};
    for (const f of snap.files) {
      const c = byId[f.id], ext = ((/\.([a-z]+)$/i.exec(new URL(f.url).pathname) || [])[1] || "pdf").toLowerCase().replace("jpeg", "jpg");
      links[f.id] = `/f/${encodeURIComponent(f.id)}.${ext}?k=b&e=${e}&s=${await mac(`backup|${f.id}|${c.v || 1}|${e}`)}`;
    }
    return res.status(200).json({ snapshot: snap, links });
  } catch (err) {
    console.error("backup", err?.message || err);
    return res.status(500).json({ error: "server" });
  }
}
