/* Credential IDs: PROGRAM-XXXX-XXXX in Crockford base32 (no I, L, O, U, so nothing is misread).
   The last character is a check character: a mistyped or swapped character is caught before any lookup.
   Shared by the website and the API. */
export const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/* typed text -> canonical form: upper case, look-alikes fixed (O->0, I/L->1), spaces dropped */
export function normalize(raw) {
  const s = String(raw || "").toUpperCase().replace(/\s+/g, "").replace(/[–—_]/g, "-");
  const m = s.match(/^([A-Z0-9]{2,12})-?([0-9A-Z]{4})-?([0-9A-Z]{4})$/);
  if (!m) return s;
  const fix = (x) => x.replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V");
  return `${m[1]}-${fix(m[2])}-${fix(m[3])}`;
}

function check(prefix, body) {
  let sum = 0;
  const all = (prefix + body).split("");
  all.forEach((c, i) => {
    const v = ALPHA.indexOf(c) >= 0 ? ALPHA.indexOf(c) : c.charCodeAt(0) % 32;
    sum += v * ((i % 7) + 1) + (i * 3);
  });
  return ALPHA[sum % 32];
}

export function makeId(prefix, rand = Math.random) {
  let body = "";
  for (let i = 0; i < 7; i++) body += ALPHA[Math.floor(rand() * 32)];
  const c = check(prefix, body);
  const full = body + c;
  return `${prefix}-${full.slice(0, 4)}-${full.slice(4)}`;
}

/* "ok" | "format" | "typo" */
export function validate(id) {
  const m = String(id).match(/^([A-Z0-9]{2,12})-([0-9A-HJKMNP-TV-Z]{4})-([0-9A-HJKMNP-TV-Z]{4})$/);
  if (!m) return "format";
  const body = m[2] + m[3];
  return check(m[1], body.slice(0, 7)) === body[7] ? "ok" : "typo";
}

export const PASS = 90; /* score at or above this earns Excellence */
export const tierOf = (score) => (Number(score) >= PASS ? "excellence" : "completion");
