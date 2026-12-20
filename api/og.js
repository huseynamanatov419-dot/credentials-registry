// GET /api/og?id=WELLOPS-XXXX-XXXX -> 1200x630 PNG share card (what LinkedIn, WhatsApp and Telegram show next to the link)
import { readFileSync } from "node:fs";
import { ImageResponse } from "@vercel/og";
import { createElement as h } from "react";
import { lookup } from "./_registry.js";
import { ipOf, limited } from "./_lib.js";

const font = (f) => readFileSync(new URL(`./_fonts/${f}.woff`, import.meta.url));
let FONTS;
const fonts = () => (FONTS ??= [
  ["Literata", "literata-latin-400-normal", 400, "normal"], ["LiterataX", "literata-latin-ext-400-normal", 400, "normal"],
  ["Literata", "literata-latin-400-italic", 400, "italic"], ["LiterataX", "literata-latin-ext-400-italic", 400, "italic"],
  ["Onest", "onest-latin-400-normal", 400, "normal"], ["OnestX", "onest-latin-ext-400-normal", 400, "normal"],
  ["Onest", "onest-latin-600-normal", 600, "normal"], ["OnestX", "onest-latin-ext-600-normal", 600, "normal"],
].map(([name, f, weight, style]) => ({ name, data: font(f), weight, style })));

const C = { paper: "#f3f0e8", ink: "#141d26", muted: "#55626d", seal: "#1B2540", gold: "#8a6418", goldBright: "#d9a441", steel: "#52606c", ok: "#1e7a4f", bad: "#b0392a" };

function card({ credential: c, program: p }) {
  const ex = c?.tier === "excellence";
  const tint = c?.revoked ? "#6b747c" : ex ? C.gold : C.steel;
  const state = !c ? null : c.revoked ? ["Revoked", C.bad] : ["Verified", C.ok];
  return h("div", { style: { width: 1200, height: 630, display: "flex", background: C.paper, fontFamily: "Onest, OnestX", color: C.ink, position: "relative" } },
    h("div", { style: { position: "absolute", top: 28, left: 28, width: 1144, height: 574, border: `2px solid ${ex ? "rgba(169,122,34,.55)" : "rgba(82,96,108,.45)"}`, borderRadius: 6, display: "flex" } }),
    h("div", { style: { display: "flex", flexDirection: "column", padding: "76px 80px", flex: 1 } },
      state && h("div", { style: { display: "flex", alignItems: "center", gap: 12, fontSize: 26, fontWeight: 600, color: state[1] } },
        h("div", { style: { width: 18, height: 18, borderRadius: 9, background: state[1] } }), state[0]),
      h("div", { style: { fontFamily: "Literata, LiterataX", fontStyle: "italic", fontSize: c && c.name.length > 22 ? 70 : 84, lineHeight: 1.04, marginTop: 34, maxWidth: 760 } }, c ? c.name : "Certificate not found"),
      c && h("div", { style: { fontFamily: "Literata, LiterataX", fontSize: 38, color: ex ? C.gold : C.seal, marginTop: 22 } }, ex ? "Certificate of Excellence" : "Certificate of Completion"),
      p && h("div", { style: { fontSize: 28, color: C.muted, marginTop: 14, maxWidth: 760, lineHeight: 1.3 } }, p.title),
      h("div", { style: { marginTop: "auto", display: "flex", gap: 18, fontSize: 24, color: C.muted } }, c ? `Credential ID  ${c.id}` : "Check the code and try again")),
    c && c.score != null && h("div", { style: { width: 330, display: "flex", alignItems: "center", justifyContent: "center" } },
      h("div", { style: { width: 230, height: 230, borderRadius: 115, background: tint, display: "flex", alignItems: "center", justifyContent: "center", border: "10px solid rgba(255,255,255,.55)" } },
        h("div", { style: { display: "flex", alignItems: "flex-start", color: "#fff", fontFamily: "Literata, LiterataX" } },
          h("span", { style: { fontSize: 92, lineHeight: 1 } }, String(Math.round(c.score ?? 0))), h("span", { style: { fontSize: 40, marginTop: 10 } }, "%")))));
}

export default async function handler(req, res) {
  try {
    /* cached at the edge, so only a cache miss counts; 40 a minute per address */
    if (await limited("og", ipOf(req), 40, 60)) { res.setHeader("Retry-After", "60"); res.setHeader("Cache-Control", "no-store"); return res.status(429).end(); }
    const r = await lookup(req.query.id);
    const img = new ImageResponse(card(r.status === 200 ? r : {}), { width: 1200, height: 630, fonts: fonts() });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800");
    res.status(200).end(Buffer.from(await img.arrayBuffer()));
  } catch (e) {
    console.error("og", e);
    res.status(500).end();
  }
}
