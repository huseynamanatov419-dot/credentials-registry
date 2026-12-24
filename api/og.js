// GET /api/og?id=WELLOPS-XXXX-XXXX -> 1200x630 PNG share card (what LinkedIn, WhatsApp and Telegram show next to the link)
import { readFileSync } from "node:fs";
import { ImageResponse } from "@vercel/og";
import { createElement as h } from "react";
import { lookup } from "./_registry.js";
import { ipOf, limited } from "./_lib.js";

/* the URLs are written out in full so Vercel's bundler sees the files and ships them with the function */
const font = (f) => readFileSync(new URL(`./_fonts/${f}.woff`, import.meta.url));
let FONTS, LOGO;
/* the site's own type: Lora for names and figures, Onest for text, JetBrains Mono for IDs and labels
   (each face twice: the latin file, then latin-ext for ə, ş, ğ …) */
const fonts = () => (FONTS ??= [
  ["Lora", "lora-latin-500-normal", 500, "normal"], ["LoraX", "lora-latin-ext-500-normal", 500, "normal"],
  ["Lora", "lora-latin-500-italic", 500, "italic"], ["LoraX", "lora-latin-ext-500-italic", 500, "italic"],
  ["Onest", "onest-latin-400-normal", 400, "normal"], ["OnestX", "onest-latin-ext-400-normal", 400, "normal"],
  ["Onest", "onest-latin-600-normal", 600, "normal"], ["OnestX", "onest-latin-ext-600-normal", 600, "normal"],
  ["Mono", "jetbrains-mono-latin-500-normal", 500, "normal"], ["MonoX", "jetbrains-mono-latin-ext-500-normal", 500, "normal"],
].map(([name, f, weight, style]) => ({ name, data: font(f), weight, style })));
const logo = () => (LOGO ??= `data:image/png;base64,${readFileSync(new URL("./_assets/imeche-logo.png", import.meta.url)).toString("base64")}`);

/* DESIGN.md: architectural grey ground, white sheet, carbon text, IMechE red; gold only for Excellence */
const C = { ground: "#DCDCD9", sheet: "#FFFFFF", line: "#C6C6C2", ink: "#141413", muted: "#4A4A48", faint: "#5C5C59", red: "#E30613", redInk: "#A8040D", gold: "#8A6410", ok: "#15803D", okTint: "#DCFCE7", bad: "#C0050F", badTint: "#FDE2E3", sunk: "#ECECEA" };
const SERIF = "Lora, LoraX", SANS = "Onest, OnestX", MONO = "Mono, MonoX";

function card({ credential: c, program: p }) {
  const ex = c?.tier === "excellence";
  const state = !c ? ["Not found", C.faint, C.sunk] : c.revoked ? ["Revoked", C.bad, C.badTint] : ["Verified", C.ok, C.okTint];
  const score = c && c.score != null ? Math.round(c.score) : null;
  return h("div", { style: { width: 1200, height: 630, display: "flex", background: C.ground, padding: 40, fontFamily: SANS, color: C.ink } },
    h("div", { style: { flex: 1, display: "flex", flexDirection: "column", background: C.sheet, borderRadius: 22, border: `1px solid ${C.line}`, padding: "44px 56px 40px", position: "relative" } },
      /* top: the chapter's mark and the state of this credential */
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
        h("img", { src: logo(), width: 146, height: 60, style: { objectFit: "contain" } }),
        h("div", { style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 999, background: state[2], color: state[1], fontFamily: MONO, fontSize: 20, letterSpacing: 2, textTransform: "uppercase" } },
          h("div", { style: { width: 12, height: 12, borderRadius: 6, background: state[1] } }), state[0])),
      /* the person and what they earned */
      h("div", { style: { display: "flex", flexDirection: "column", marginTop: 34, maxWidth: score != null ? 780 : 1000 } },
        c && h("div", { style: { fontFamily: MONO, fontSize: 18, letterSpacing: 3, color: C.faint, textTransform: "uppercase" } }, "Certificate holder"),
        h("div", { style: { fontFamily: SERIF, fontWeight: 500, fontSize: c && c.name.length > 22 ? 62 : 76, lineHeight: 1.04, letterSpacing: -1.2, marginTop: 10 } }, c ? c.name : "No certificate has this code"),
        c && h("div", { style: { fontFamily: SERIF, fontStyle: "italic", fontSize: 34, marginTop: 16, color: ex ? C.gold : C.redInk } }, ex ? "Certificate of Excellence" : c.tier === "verified" ? "Verified Credential" : "Certificate of Completion"),
        p && h("div", { style: { fontSize: 26, color: C.muted, marginTop: 10, lineHeight: 1.3 } }, p.title)),
      /* bottom: the ID people type to check it */
      h("div", { style: { marginTop: "auto", display: "flex", alignItems: "flex-end", justifyContent: "space-between" } },
        h("div", { style: { display: "flex", flexDirection: "column" } },
          h("div", { style: { fontFamily: MONO, fontSize: 16, letterSpacing: 3, color: C.faint, textTransform: "uppercase" } }, c ? "Credential ID" : "Check the code and try again"),
          c && h("div", { style: { fontFamily: MONO, fontSize: 32, marginTop: 6, letterSpacing: 1 } }, c.id)),
        h("div", { style: { fontFamily: MONO, fontSize: 16, color: C.faint, letterSpacing: 1 } }, "IMechE ASOIU · Official Credentials Registry")),
      /* the grade, as the site's stat capsules show it: figure, label, a red bar to the score */
      score != null && h("div", { style: { position: "absolute", right: 56, top: 150, width: 250, display: "flex", flexDirection: "column", padding: "26px 28px", borderRadius: 18, border: `1px solid ${C.line}`, background: C.sunk } },
        h("div", { style: { display: "flex", alignItems: "flex-start", fontFamily: SERIF, fontWeight: 500, color: C.ink } },
          h("span", { style: { fontSize: 88, lineHeight: 1 } }, String(score)), h("span", { style: { fontSize: 38, marginTop: 8 } }, "%")),
        h("div", { style: { fontSize: 20, color: C.muted, marginTop: 8 } }, "final quiz"),
        h("div", { style: { display: "flex", marginTop: 18, height: 6, borderRadius: 3, background: "rgba(20,20,19,.1)" } },
          h("div", { style: { width: `${Math.max(2, Math.min(100, score))}%`, height: 6, borderRadius: 3, background: ex ? C.gold : C.red } })))),
    /* a thin IMechE red rule along the top of the sheet */
    h("div", { style: { position: "absolute", left: 62, right: 62, top: 40, height: 5, background: C.red, borderRadius: 3 } }));
}

export default async function handler(req, res) {
  try {
    /* cached at the edge, so only a cache miss counts; 40 a minute per address */
    if (await limited("og", ipOf(req), 40, 60)) { res.setHeader("Retry-After", "60"); res.setHeader("Cache-Control", "no-store"); return res.status(429).end(); }
    const r = await lookup(req.query.id);
    /* an old version's URL never renders old data again: it points to the current one */
    const cur = String(r.credential?.v || 1);
    if (r.status === 200 && req.query.v != null && String(req.query.v) !== cur) {
      res.setHeader("Cache-Control", "public, s-maxage=60");
      res.setHeader("Location", `/api/og?id=${encodeURIComponent(r.id)}&v=${encodeURIComponent(cur)}`);
      return res.status(302).end();
    }
    const img = new ImageResponse(card(r.status === 200 ? r : {}), { width: 1200, height: 630, fonts: fonts() });
    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "public, max-age=600, s-maxage=3600, stale-while-revalidate=600");
    res.status(200).end(Buffer.from(await img.arrayBuffer()));
  } catch (e) {
    console.error("og", e);
    res.status(500).end();
  }
}
