// Restore a "Full JSON backup" from the admin panel into the Redis store.
//   node scripts/restore.mjs backup.json            -> dry run: says what would change, writes nothing
//   node scripts/restore.mjs backup.json --write    -> adds what is missing; existing records are kept
//   node scripts/restore.mjs backup.json --write --overwrite   -> backup wins for every record it holds
// Needs KV_REST_API_URL and KV_REST_API_TOKEN (or REGISTRY_KV_REST_API_URL / _TOKEN) in the environment:
//   vercel env pull .env.local && node --env-file=.env.local scripts/restore.mjs backup.json
// The admin password, sessions and PDF files are not part of a backup (PDFs stay in Blob, linked by URL).
import { readFileSync } from "node:fs";
import { Redis } from "@upstash/redis";

const [file, ...flags] = process.argv.slice(2);
const write = flags.includes("--write"), overwrite = flags.includes("--overwrite");
if (!file) { console.error("Usage: node scripts/restore.mjs <backup.json> [--write] [--overwrite]"); process.exit(1); }

const b = JSON.parse(readFileSync(file, "utf8"));
if (b.format !== "credentials-registry-backup") { console.error("This is not a registry backup file."); process.exit(1); }
const E = process.env;
const url = E.REGISTRY_KV_REST_API_URL || E.KV_REST_API_URL, token = E.REGISTRY_KV_REST_API_TOKEN || E.KV_REST_API_TOKEN;
if (!url || !token) { console.error("Set KV_REST_API_URL and KV_REST_API_TOKEN first."); process.exit(1); }
const redis = new Redis({ url, token });

async function put(key, items, label) {
  const have = (await redis.hgetall(key)) || {};
  const out = {};
  for (const x of items) if (x?.id && (overwrite || !have[x.id])) out[x.id] = x;
  console.log(`${label}: ${items.length} in backup, ${Object.keys(have).length} in store, ${Object.keys(out).length} to write`);
  if (write && Object.keys(out).length) await redis.hset(key, out);
}

console.log(`Backup from ${b.exportedAt}${write ? "" : "  (dry run: add --write to apply)"}`);
await put("cv:prog", b.programs || [], "programs");
await put("cv:cred", b.creds || [], "credentials");
const views = Object.fromEntries(Object.entries(b.views || {}).filter(([, v]) => Number.isFinite(+v)));
console.log(`view counts: ${Object.keys(views).length}`);
if (write && Object.keys(views).length) {
  const have = (await redis.hgetall("cv:views")) || {};
  const out = Object.fromEntries(Object.entries(views).filter(([k]) => overwrite || have[k] == null));
  if (Object.keys(out).length) await redis.hset("cv:views", out);
}
if (write && b.hidden?.length) await redis.sadd("cv:hidden_programs", ...b.hidden);
console.log(write ? "Done." : "Nothing was written.");
