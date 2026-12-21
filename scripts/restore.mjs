// Restore a "Full JSON backup" from the admin panel into the Redis store.
//   node scripts/restore.mjs backup.json            -> dry run: says what would change, writes nothing
//   node scripts/restore.mjs backup.json --write    -> adds what is missing; existing records are kept
//   node scripts/restore.mjs backup.json --write --overwrite   -> the backup wins for every record it holds;
//        the hidden-program set and the audit log become exactly the backup's
// Restores programs, credentials, view counts, feedback, hidden programs, orphan blob URLs and the audit log.
// Needs KV_REST_API_URL and KV_REST_API_TOKEN (or REGISTRY_KV_REST_API_URL / _TOKEN) in the environment:
//   vercel env pull .env.local && node --env-file=.env.local scripts/restore.mjs backup.json
// The admin password, sessions and PDF files are not part of a backup (PDFs stay in Blob, linked by URL).
import { readFileSync } from "node:fs";
import { Redis } from "@upstash/redis";
import { restore, checkBackup } from "./restore-core.mjs";

const [file, ...flags] = process.argv.slice(2);
const write = flags.includes("--write"), overwrite = flags.includes("--overwrite");
if (!file) { console.error("Usage: node scripts/restore.mjs <backup.json> [--write] [--overwrite]"); process.exit(1); }

let b;
try { b = checkBackup(JSON.parse(readFileSync(file, "utf8"))); } catch (e) { console.error(e.message); process.exit(1); }
const E = process.env;
const url = E.REGISTRY_KV_REST_API_URL || E.KV_REST_API_URL, token = E.REGISTRY_KV_REST_API_TOKEN || E.KV_REST_API_TOKEN;
if (!url || !token) { console.error("Set KV_REST_API_URL and KV_REST_API_TOKEN first."); process.exit(1); }

console.log(`Backup from ${b.exportedAt}${write ? (overwrite ? "  (write, backup wins)" : "  (write, add missing)") : "  (dry run: add --write to apply)"}`);
await restore(new Redis({ url, token }), b, { write, overwrite, log: (m) => console.log(m) });
console.log(write ? "Done." : "Nothing was written.");
