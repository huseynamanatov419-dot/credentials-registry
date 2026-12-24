// Check or restore a full backup (.cvbak from scripts/backup.mjs).
//   node scripts/restore-full.mjs registry-2026-12-28.cvbak                 -> decrypt and verify every checksum; writes nothing
//   node scripts/restore-full.mjs registry-….cvbak --files                  -> also upload the files again (private store when
//        BLOB_PRIVATE_READ_WRITE_TOKEN is set, else BLOB_READ_WRITE_TOKEN) and write restored-snapshot.json whose
//        credentials point to the new copies
// Then restore the records with:  node scripts/restore.mjs restored-snapshot.json [--write] [--overwrite]
// Needs BACKUP_PASSPHRASE. Nothing in the live registry is overwritten by this script.
import { readFileSync, writeFileSync } from "node:fs";
import { put } from "@vercel/blob";
import { verify } from "./backup-core.mjs";
import { digest } from "../src/core/canon.js";

const [file, ...flags] = process.argv.slice(2);
if (!file) { console.error("Usage: node scripts/restore-full.mjs <backup.cvbak> [--files]"); process.exit(1); }
const E = process.env;
try {
  const { snapshot, manifest, files } = await verify(readFileSync(file), E.BACKUP_PASSPHRASE || "");
  console.log(`OK: backup of ${snapshot.exportedAt} · ${snapshot.creds.length} credentials · ${manifest.files.length} files · every checksum matches`);
  if (!flags.includes("--files")) process.exit(0);
  const priv = !!E.BLOB_PRIVATE_READ_WRITE_TOKEN, token = priv ? E.BLOB_PRIVATE_READ_WRITE_TOKEN : E.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("Set BLOB_PRIVATE_READ_WRITE_TOKEN (or BLOB_READ_WRITE_TOKEN) to upload the files.");
  const map = {};
  for (const f of manifest.files) {
    const ext = f.name.split(".").pop();
    const r = await put(`certs/${f.id.split("-")[0]}/${f.id}.${ext}`, files.get(f.name), { access: priv ? "private" : "public", token, addRandomSuffix: true, contentType: ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : "image/jpeg" });
    map[f.url] = r.url;
    console.log(`uploaded ${f.id}`);
  }
  const restored = { ...snapshot, creds: snapshot.creds.map((c) => (c.file && map[c.file] ? { ...c, file: map[c.file] } : c)), files: snapshot.files.map((f) => ({ ...f, url: map[f.url] || f.url })) };
  restored.integrity = digest(restored);
  writeFileSync("restored-snapshot.json", JSON.stringify(restored));
  console.log("restored-snapshot.json written. Next: node scripts/restore.mjs restored-snapshot.json (dry run first).");
} catch (e) {
  console.error(`FAILED: ${e.message}`);
  process.exit(1);
}
