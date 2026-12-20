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

/* The one public address of the registry. Every QR code, LinkedIn link and Canva row is built from it,
   never from the address the admin happens to be on (a preview link would end up printed on certificates).
   Set VITE_SITE_URL (site) and SITE_URL (API) in Vercel when the site moves to its own domain. */
const DEFAULT_SITE = "https://credentials-registry.vercel.app";
export const SITE = String((typeof process !== "undefined" && process.env?.SITE_URL) || import.meta.env?.VITE_SITE_URL || DEFAULT_SITE).replace(/\/+$/, "");
export const verifyUrl = (id) => `${SITE}/c/${id}`;
