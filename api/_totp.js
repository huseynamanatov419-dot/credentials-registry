// Time-based one-time passwords (RFC 6238, SHA-1, 30 s, 6 digits): what Google Authenticator, Microsoft
// Authenticator, 1Password and the rest all read. Plus one-time recovery codes, kept only as hashes.
import crypto from "node:crypto";

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function b32encode(buf) {
  let bits = 0, val = 0, out = "";
  for (const byte of buf) { val = (val << 8) | byte; bits += 8; while (bits >= 5) { out += B32[(val >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(val << (5 - bits)) & 31];
  return out;
}
export function b32decode(s) {
  const clean = String(s).toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0, val = 0; const out = [];
  for (const ch of clean) { val = (val << 5) | B32.indexOf(ch); bits += 5; if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}

export const newSecret = () => b32encode(crypto.randomBytes(20)); /* 160 bits, as RFC 4226 recommends */
export const step = (now = Date.now()) => Math.floor(now / 30000);

export function code(secret, t) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(t));
  const h = crypto.createHmac("sha1", b32decode(secret)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, "0");
}

/* the step that matched (one step of clock drift either way), or -1; a step at or before `last` was already
   used and is refused, so a code seen over someone's shoulder cannot be replayed */
export function check(secret, input, last = -1, now = Date.now()) {
  const c = String(input || "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(c)) return -1;
  const t = step(now);
  for (const d of [0, -1, 1]) {
    const s = t + d;
    if (s <= last) continue;
    const want = code(secret, s);
    if (crypto.timingSafeEqual(Buffer.from(want), Buffer.from(c))) return s;
  }
  return -1;
}

export const uri = (secret, label = "admin", issuer = "IMechE ASOIU Registry") =>
  `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(label)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;

/* recovery codes: 10 of them, xxxxx-xxxxx from an unambiguous alphabet; the store keeps SHA-256 hashes only */
const RC = "abcdefghjkmnpqrstuvwxyz23456789";
export function recoveryCodes(n = 10) {
  return Array.from({ length: n }, () => {
    const b = crypto.randomBytes(10);
    const s = [...b].map((x) => RC[x % RC.length]).join("");
    return `${s.slice(0, 5)}-${s.slice(5)}`;
  });
}
export const hashCode = (c) => crypto.createHash("sha256").update(String(c).trim().toLowerCase()).digest("hex");

/* the TOTP secret is kept encrypted (AES-256-GCM). Key: MFA_ENCRYPTION_KEY when set (recommended: then a copy
   of the database alone cannot mint codes); otherwise derived from the store's own signing secret. */
const keyOf = (fallback) => crypto.createHash("sha256").update(process.env.MFA_ENCRYPTION_KEY || `mfa:${fallback}`).digest();
export function seal(secret, fallback) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", keyOf(fallback), iv);
  const enc = Buffer.concat([c.update(secret, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((x) => x.toString("base64url")).join(".");
}
export function open(sealed, fallback) {
  const [iv, tag, enc] = String(sealed).split(".").map((x) => Buffer.from(x, "base64url"));
  const d = crypto.createDecipheriv("aes-256-gcm", keyOf(fallback), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}
