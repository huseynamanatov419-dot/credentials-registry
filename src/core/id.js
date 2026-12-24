/* Credential IDs: PROGRAM-XXXX-XXXX in Crockford base32 (no I, L, O, U, so nothing is misread).
   The last character is a check character, computed with the Damm algorithm over GF(32).
   Shared by the website, the API and the tests (tests/id.test.mjs).

   Why Damm and not Luhn mod 32: Luhn mod N misses one adjacent swap, the two symbols worth 0 and N-1
   (here "0" and "Z", so "0Z" <-> "Z0" would pass). Damm's quasigroup is totally anti-symmetric, which proves
   that EVERY single-character change and EVERY swap of two neighbouring characters in the 8-character code
   is caught. The operation is  i * d = x·i + d  in GF(2^5) with x^5 + x^2 + 1; the code is valid when the
   running value ends at 0. The program prefix seeds the running value, so the same code under another
   program does not pass either (caught 31 times in 32). */
export const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const PREFIX_ALPHA = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/* typed text -> canonical form: upper case, look-alikes fixed (O->0, I/L->1), spaces dropped */
export function normalize(raw) {
  const s = String(raw || "").toUpperCase().replace(/\s+/g, "").replace(/[–—_]/g, "-");
  const m = s.match(/^([A-Z0-9]{2,12})-?([0-9A-Z]{4})-?([0-9A-Z]{4})$/);
  if (!m) return s;
  const fix = (x) => x.replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V");
  return `${m[1]}-${fix(m[2])}-${fix(m[3])}`;
}

const times = (v) => ((v << 1) ^ (v & 16 ? 0b100101 : 0)) & 31; /* multiply by x in GF(32) */
const step = (i, d) => times(i) ^ d;                              /* the quasigroup operation */
const seed = (prefix) => [...prefix].reduce((i, ch) => step(i, PREFIX_ALPHA.indexOf(ch) & 31), 0);
const run = (prefix, code) => [...code].reduce((i, ch) => step(i, ALPHA.indexOf(ch)), seed(prefix));

/* the character that brings the running value to 0 */
export const checkChar = (prefix, body7) => ALPHA[times(run(prefix, body7))];

/* the check used before December 2026; IDs issued with it stay valid if they are in the registry */
function legacyCheck(prefix, body) {
  let sum = 0;
  (prefix + body).split("").forEach((c, i) => {
    const v = ALPHA.indexOf(c) >= 0 ? ALPHA.indexOf(c) : c.charCodeAt(0) % 32;
    sum += v * ((i % 7) + 1) + (i * 3);
  });
  return ALPHA[sum % 32];
}

/* a uniform number in [0, 1) from the platform's CSPRNG (Web Crypto: browsers and Node 19+). 2^32 is a multiple of
   32, so floor(x * 32) picks each of the 32 letters with exactly equal chance. Tests may pass their own rand. */
export function secureRand() {
  const a = new Uint32Array(1);
  globalThis.crypto.getRandomValues(a);
  return a[0] / 4294967296;
}

export function makeId(prefix, rand = secureRand) {
  let body = "";
  for (let i = 0; i < 7; i++) body += ALPHA[Math.floor(rand() * 32)];
  const full = body + checkChar(prefix, body);
  return `${prefix}-${full.slice(0, 4)}-${full.slice(4)}`;
}

const SHAPE = /^([A-Z0-9]{2,12})-([0-9A-HJKMNP-TV-Z]{4})-([0-9A-HJKMNP-TV-Z]{4})$/;

/* "ok" (current check) | "legacy" (only the old check: answer only if the registry has it) | "format" | "typo" */
export function validate(id) {
  const m = String(id).match(SHAPE);
  if (!m) return "format";
  const code = m[2] + m[3];
  if (run(m[1], code) === 0) return "ok";
  return legacyCheck(m[1], code.slice(0, 7)) === code[7] ? "legacy" : "typo";
}

/* well-formed enough to look up (the registry has the last word on legacy IDs) */
export const lookupable = (v) => v === "ok" || v === "legacy";

/* for the tests only */
export const _damm = { step, times, run };

export const PASS = 90; /* score at or above this earns Excellence */
export const tierOf = (score) => (Number(score) >= PASS ? "excellence" : "completion");
