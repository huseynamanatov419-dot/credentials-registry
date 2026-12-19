/* Who issues the certificates. Change these lines and every page follows. */
export const BRAND = {
  issuer: "IEEE ASOIU Student Branch",
  short: "IEEE ASOIU",
  unit: "Credentials",
  city: "Baku, Azerbaijan",
  email: "",   /* contact e-mail shown in the footer */
  links: { instagram: "", linkedin: "" },   /* full profile URLs; empty ones are hidden */
  site: typeof location !== "undefined" ? location.origin : "",
};
export const verifyUrl = (id) => `${BRAND.site}/c/${id}`;
