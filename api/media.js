// GET /api/media -> { configured, media: { [eventSlug]: [{ id, name, mimeType, type, thumbnailUrl, viewUrl }] }, updated }
// Reads the PR team's Google Drive folder (see api/_media.js), keeps the answer in the store for 10 minutes and
// at the edge for the same, so Drive is asked at most a few times an hour. Without the Drive settings, or if
// Drive fails and nothing is kept, the answer is an empty map and the cards keep their placeholders.
import { ipOf, limited, redis } from "./_lib.js";
import { driveConfig, readDrive } from "./_media.js";

const KEY = "cv:media:v2", LAST = "cv:media:v2:last", TTL = 600;

export default async function handler(req, res, deps = {}) {
  const cfg = (deps.config ?? driveConfig)();
  const store = deps.redis ?? redis;
  const send = (code, body, edge = true) => {
    res.setHeader("Cache-Control", edge ? `public, s-maxage=${TTL}, stale-while-revalidate=300` : "no-store");
    return res.status(code).json(body);
  };
  try {
    if (!cfg) return send(200, { configured: false, media: {} });
    if (await limited("media", ipOf(req), 60, 60)) { res.setHeader("Retry-After", "60"); return send(429, { error: "busy" }, false); }
    const hit = store && (await store.get(KEY));
    if (hit) return send(200, hit);
    try {
      const out = { configured: true, media: await readDrive(cfg, deps.fetch ?? fetch), updated: new Date().toISOString() };
      if (store) { await store.set(KEY, out, { ex: TTL }); await store.set(LAST, out); }
      return send(200, out);
    } catch (e) {
      console.error("media", e.message);
      const last = store && (await store.get(LAST)); /* Drive is down or the key is wrong: show what we had */
      return send(200, last || { configured: true, media: {}, error: "drive" });
    }
  } catch (e) {
    console.error("media", e);
    return send(200, { configured: !!cfg, media: {}, error: "server" }, false);
  }
}
