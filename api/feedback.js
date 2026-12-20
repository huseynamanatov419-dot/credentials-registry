// POST /api/feedback {name?, contact, category, message, website?} -> { ok: true }
// Messages from the site's "Feedback & Contact" form. Kept in the store under cv:feedback (one field per message,
// newest id first by time), read and cleared in the admin panel. 5 messages per 10 minutes per address; a hidden
// "website" field that people never see catches simple bots.
import crypto from "node:crypto";
import { redis, ready, K, body, clean, ipOf, limited } from "./_lib.js";

export const CATS = ["training", "correction", "sponsor", "other"];
const MAX = 1000; // the store keeps the newest 1000

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "method" }); }
  try {
    if (!redis) return res.status(503).json({ error: "store" });
    await ready();
    const b = body(req);
    if (b.website) return res.status(200).json({ ok: true }); // a bot filled the hidden field: say yes, keep nothing
    if (await limited("feedback", ipOf(req), 5, 600)) { res.setHeader("Retry-After", "600"); return res.status(429).json({ error: "busy" }); }
    const m = {
      name: clean(b.name, 120), contact: clean(b.contact, 200), source: b.source === "footer" ? "footer" : "form", category: CATS.includes(b.category) ? b.category : "other",
// eslint-disable-next-line no-control-regex -- stripping control characters is the point
      message: String(b.message ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim().slice(0, 4000),
    };
    /* the footer's one-line form sends no contact; the full form always does */
    if (m.message.length < 5 || (b.source !== "footer" && !m.contact)) return res.status(400).json({ error: "fields" });
    const id = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}`;
    await redis.hset(K.feedback, { [id]: { id, ...m, at: new Date().toISOString(), read: false } });
    /* keep the store small: past the cap, the oldest go */
    const n = await redis.hlen(K.feedback);
    if (n > MAX) { const ids = Object.keys((await redis.hgetall(K.feedback)) || {}).sort(); await redis.hdel(K.feedback, ...ids.slice(0, n - MAX)); }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("feedback", e);
    return res.status(500).json({ error: "server" });
  }
}
