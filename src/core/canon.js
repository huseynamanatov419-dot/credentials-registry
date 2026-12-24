/* Stable JSON (keys sorted) and the SHA-256 checksum of a registry backup. Node only (uses node:crypto). */
import crypto from "node:crypto";

export const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(",")}]` : v && typeof v === "object"
  ? `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}` : JSON.stringify(v ?? null));
export const digest = (snap) => { const { integrity: _i, ...rest } = snap; void _i; return crypto.createHash("sha256").update(canon(rest)).digest("hex"); };
export const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
