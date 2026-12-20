/* Who issues the certificates. Change these lines and every page follows. */
export const SITE_TITLE = "IMechE ASOIU · Official Proof & Credential Vault";

export const BRAND = {
  /* The organisation's name is left empty on purpose until it is decided; every page reads it from here. */
  issuer: "",          /* full name, e.g. on certificates and in the footer */
  short: "",           /* short name next to the logo */
  unit: "Credentials",
  city: "Baku, Azerbaijan",
  email: "",   /* contact e-mail shown in the footer */
  links: { linkedin: "https://www.linkedin.com/company/imeche-asoiu-student-chapter/posts/", instagram: "https://www.instagram.com/imeche_asoiu/" },
};

/* The one public address of the registry. Every QR code, LinkedIn link, Canva row and OG preview is built from it.
   Order: 1) SITE_URL (API) / VITE_SITE_URL (site), set in Vercel; 2) in the browser, the address the page is on,
   but only on a real public domain (never a Vercel preview link or localhost, which would end up printed on
   certificates); 3) the original vercel.app address, which keeps working after any move. */
const DEFAULT_SITE = "https://credentials-registry.vercel.app";
const envSite = (typeof process !== "undefined" && process.env?.SITE_URL) || import.meta.env?.VITE_SITE_URL || "";
function publicOrigin() {
  if (typeof location === "undefined" || location.protocol !== "https:") return "";
  const h = location.hostname;
  if (h === new URL(DEFAULT_SITE).hostname) return location.origin;
  if (h.endsWith(".vercel.app") || h === "localhost" || /^[\d.]+$/.test(h)) return ""; /* preview links, local runs */
  return location.origin; /* e.g. https://imeche-asoiu.is-a.dev */
}
export const SITE = String(envSite || publicOrigin() || DEFAULT_SITE).replace(/\/+$/, "");
export const verifyUrl = (id) => `${SITE}/c/${id}`;
