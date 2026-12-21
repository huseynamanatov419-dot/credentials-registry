// /c/:id is answered here: the site's own index.html with this credential's title, description and share card
// written into <head>, so a link pasted into LinkedIn, WhatsApp or Telegram shows who earned what. The page itself
// is the same single-page app; people see no difference.
import { lookup } from "./_registry.js";
import { SITE } from "../src/core/brand.js";
import { ipOf, limited } from "./_lib.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
let shell = null;

export default async function handler(req, res) {
  try {
    const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0];
    shell ??= await fetch(`${proto}://${req.headers.host}/index.html`).then((r) => { if (!r.ok) throw new Error("shell " + r.status); return r.text(); });
    if (await limited("page", ipOf(req), 40, 60)) { res.setHeader("Retry-After", "60"); res.setHeader("Cache-Control", "no-store"); res.setHeader("Content-Type", "text/plain; charset=utf-8"); return res.status(429).end("Too many requests. Try again in a minute."); }
    const specimen = /^SPECIMEN(-?SAMPLE)?$/i.test(String(req.query.id || "").trim());
    const r = specimen ? { id: "SPECIMEN" } : await lookup(req.query.id).catch(() => ({ status: 500 }));
    const c = r.credential, p = r.program;
    const id = r.id || String(req.query.id || "").slice(0, 40);
    const tierName = c?.tier === "excellence" ? "Certificate of Excellence" : c?.tier === "verified" ? "Verified Credential" : "Certificate of Completion";
    const title = specimen ? "Sample template, not a certificate" : c ? `${c.name} · ${p?.title || c.program}${c.revoked ? " (revoked)" : ""}` : "Certificate not found";
    const desc = specimen ? "This is a sample template from the IMechE ASOIU Museum Gallery, not an official certificate issued to anyone." : c
      ? `${tierName} · ${c.revoked ? "revoked" : "verified"} credential ${c.id}.${c.score != null ? ` Final quiz ${c.score}%.` : ""} IMechE ASOIU Student Chapter, 2026/27.`
      : "No certificate has this credential ID.";
    const url = `${SITE}/c/${encodeURIComponent(id)}`;
    /* v changes whenever the admin edits, revokes or restores: the CDN and LinkedIn see a new image URL */
    const img = `${SITE}/api/og?id=${encodeURIComponent(id)}&v=${encodeURIComponent(c?.v || 1)}`;
    const meta = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(desc)}" />`,
      `<meta name="robots" content="noindex, nofollow" />`,
      `<link rel="canonical" href="${esc(url)}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(desc)}" />`,
      `<meta property="og:image" content="${esc(img)}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta property="og:image:alt" content="${esc(title)}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
    ].join("\n    ");
    const html = shell
      .replace(/<title>[\s\S]*?<\/title>/, "")
      .replace(/<meta name="description"[^>]*>/, "")
      .replace(/<meta property="og:[^>]*>\s*/g, "")
      .replace("</head>", `    ${meta}\n  </head>`);
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.status(200).end(html); /* the page itself says "not found"; noindex keeps it out of search */
  } catch (e) {
    console.error("page", e);
    res.setHeader("Location", "/");
    res.status(302).end();
  }
}
