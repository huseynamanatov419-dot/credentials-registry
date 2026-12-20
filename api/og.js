// GET /api/og?id=ETAP26-XXXX-XXXX -> 1200x630 PNG share card (what LinkedIn, WhatsApp and Telegram show next to the link)
import { readFileSync } from "node:fs";
import { ImageResponse } from "@vercel/og";
import { createElement as h } from "react";
import { lookup } from "./_registry.js";

const font = (f) => readFileSync(new URL(`./_fonts/${f}.woff`, import.meta.url));
let FONTS;
const fonts = () => (FONTS ??= [
  ["Jakarta", "plus-jakarta-sans-latin-500-normal", 500], ["JakartaX", "plus-jakarta-sans-latin-ext-500-normal", 500],
  ["Jakarta", "plus-jakarta-sans-latin-700-normal", 700], ["JakartaX", "plus-jakarta-sans-latin-ext-700-normal", 700],
].map(([name, f, weight]) => ({ name, data: font(f), weight, style: "normal" })));

/* DESIGN.md §10: white sheet, red top rule, status pill, name, tier, program, score, ID */
const C = { paper: "#ffffff", ink: "#0f172a", muted: "#475569", line: "#e2e8f0", red: "#e30613", redInk: "#b8050f", ok: "#15803d", okTint: "#f0fdf4", bad: "#b91c1c", badTint: "#fef2f2" };

function card({ credential: c, program: p }) {
  const ex = c?.tier === "excellence";
  const state = !c ? null : c.revoked ? ["Revoked", C.bad, C.badTint] : ["Verified", C.ok, C.okTint];
  return h("div", { style: { width: 1200, height: 630, display: "flex", flexDirection: "column", background: C.paper, fontFamily: "Jakarta, JakartaX", color: C.ink, position: "relative" } },
    h("div", { style: { position: "absolute", top: 0, left: 0, width: 1200, height: 10, background: C.red, display: "flex" } }),
    h("div", { style: { display: "flex", flexDirection: "column", padding: "72px 80px 64px", flex: 1 } },
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 14, fontSize: 26, fontWeight: 700 } },
          h("div", { style: { width: 44, height: 44, borderRadius: 10, background: C.ink, display: "flex" } }), "Credentials Registry"),
        state && h("div", { style: { display: "flex", alignItems: "center", gap: 10, fontSize: 24, fontWeight: 700, color: state[1], background: state[2], border: `2px solid ${state[1]}`, borderRadius: 999, padding: "8px 20px" } }, state[0])),
      h("div", { style: { fontSize: c && c.name.length > 22 ? 64 : 76, fontWeight: 700, letterSpacing: "-0.035em", lineHeight: 1.04, marginTop: 56, maxWidth: 820 } }, c ? c.name : "Certificate not found"),
      c && h("div", { style: { fontSize: 30, fontWeight: 700, color: ex ? C.redInk : C.muted, marginTop: 18 } }, ex ? "Certificate of Excellence" : "Certificate of Completion"),
      p && h("div", { style: { fontSize: 26, fontWeight: 500, color: C.muted, marginTop: 10, maxWidth: 820 } }, p.title),
      h("div", { style: { marginTop: "auto", display: "flex", alignItems: "flex-end", justifyContent: "space-between", borderTop: `2px solid ${C.line}`, paddingTop: 24 } },
        h("div", { style: { fontSize: 24, fontWeight: 500, color: C.muted } }, c ? `Credential ID  ${c.id}` : "Check the code and try again"),
        c && h("div", { style: { display: "flex", alignItems: "baseline", gap: 10 } },
          h("span", { style: { fontSize: 72, fontWeight: 700, lineHeight: 1, color: c.revoked ? C.muted : ex ? C.red : C.ink, letterSpacing: "-0.03em" } }, `${Math.round(c.score)}%`),
          h("span", { style: { fontSize: 22, color: C.muted } }, "final quiz")))));
}

export default async function handler(req, res) {
  try {
    const r = await lookup(req.query.id);
    const img = new ImageResponse(card(r.status === 200 ? r : {}), { width: 1200, height: 630, fonts: fonts() });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
    res.status(200).end(Buffer.from(await img.arrayBuffer()));
  } catch (e) {
    console.error("og", e);
    res.status(500).end();
  }
}
