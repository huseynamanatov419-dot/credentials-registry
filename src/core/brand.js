/* Who issues the certificates. Change these lines and every page follows. */
export const BRAND = {
  /* The organisation's name is left empty on purpose until it is decided; every page reads it from here. */
  issuer: "",          /* full name, e.g. on certificates and in the footer */
  short: "",           /* short name next to the logo */
  unit: "Credentials",
  city: "Baku, Azerbaijan",
  email: "",   /* contact e-mail shown in the footer */
  links: { instagram: "", linkedin: "" },   /* full profile URLs; empty ones are hidden */
  site: typeof location !== "undefined" ? location.origin : "",
};
export const verifyUrl = (id) => `${BRAND.site}/c/${id}`;
