// Full backup: registry snapshot + every attached certificate file, checked and encrypted.
//   SITE_URL=https://credentials-registry.vercel.app BACKUP_TOKEN=… BACKUP_PASSPHRASE=… node scripts/backup.mjs [out-dir]
// Writes <out-dir>/registry-<date>.cvbak (AES-256-GCM). Exits non-zero on any problem, so a scheduled run
// that fails shows red instead of leaving a partial backup behind. Run weekly by .github/workflows/backup.yml.
import { writeFileSync, mkdirSync } from "node:fs";
import { build } from "./backup-core.mjs";

const E = process.env;
const site = (E.SITE_URL || "https://credentials-registry.vercel.app").replace(/\/$/, "");
const out = process.argv[2] || "backups";
if (!E.BACKUP_TOKEN) { console.error("Set BACKUP_TOKEN (the same value as in Vercel)."); process.exit(1); }

try {
  const r = await fetch(`${site}/api/backup`, { method: "POST", headers: { Authorization: `Bearer ${E.BACKUP_TOKEN}` } });
  if (!r.ok) throw new Error(`The site answered ${r.status}.`);
  const data = await r.json();
  const get = async (link) => { const x = await fetch(site + link); if (!x.ok) throw new Error(`A file download answered ${x.status}.`); return Buffer.from(await x.arrayBuffer()); };
  const { buffer, report } = await build(data, get, E.BACKUP_PASSPHRASE);
  mkdirSync(out, { recursive: true });
  const name = `${out}/registry-${new Date().toISOString().slice(0, 10)}.cvbak`;
  writeFileSync(name, buffer);
  console.log(`Backup written: ${name} · ${report.creds} credentials · ${report.files} files · ${(report.bytes / 1e6).toFixed(1)} MB · verified after writing`);
} catch (e) {
  console.error(`Backup FAILED: ${e.message}`);
  process.exit(1);
}
