/* The restore logic, separate from the command line so tests can run it against an in-memory store.
   Merge (default): add what the store lacks, keep what it has. Overwrite: the backup wins for every record it
   holds; the hidden-program set is cleared first and refilled from the backup; the audit log is replaced.
   Records the backup does not mention are never deleted. */
import { digest } from "../src/core/canon.js";

export const KEYS = { prog: "cv:prog", cred: "cv:cred", views: "cv:views", feedback: "cv:feedback", hidden: "cv:hidden_programs", audit: "cv:audit", orphans: "cv:orphan_blobs" };
const AUDIT_MAX = 200;
const parse = (x) => (typeof x === "string" ? JSON.parse(x) : x);

export function checkBackup(b) {
  if (!b || b.format !== "credentials-registry-backup") throw new Error("This is not a registry backup file.");
  if (b.version !== 1 && b.version !== 2) throw new Error(`Backup version ${b.version} is not supported by this script.`);
  /* version 2 carries a checksum over the whole snapshot: a damaged or edited file is refused, nothing is written */
  if (b.version === 2 && (!b.integrity || digest(b) !== b.integrity)) throw new Error("The backup's checksum does not match: the file is damaged or was changed. Nothing was restored.");
  return b;
}

export async function restore(redis, b, { write = false, overwrite = false, log = () => {} } = {}) {
  checkBackup(b);
  const report = {};

  /* hashes keyed by id: programs, credentials, feedback */
  const hash = async (key, items, label) => {
    const have = (await redis.hgetall(key)) || {};
    const out = {};
    for (const x of items || []) if (x?.id && (overwrite || !(x.id in have))) out[x.id] = x;
    report[label] = { backup: (items || []).length, store: Object.keys(have).length, write: Object.keys(out).length };
    log(`${label}: ${report[label].backup} in backup, ${report[label].store} in store, ${report[label].write} to write`);
    if (write && Object.keys(out).length) await redis.hset(key, out);
  };
  await hash(KEYS.prog, b.programs, "programs");
  /* restored credentials get a new version, so CDNs and LinkedIn fetch fresh share cards */
  const now = Date.now();
  /* provenance: a record keeps where it first came from; one without a source is marked "restore" */
  const iso = new Date(now).toISOString();
  await hash(KEYS.cred, (b.creds || []).map((c) => (c?.id ? { ...c, v: now, source: c.source || "restore", restoredAt: iso, updatedAt: iso, createdAt: c.createdAt || (c.at ? new Date(c.at).toISOString() : iso) } : c)), "credentials");
  await hash(KEYS.feedback, b.feedback, "feedback");

  /* view counts: numbers only */
  const views = Object.fromEntries(Object.entries(b.views || {}).filter(([, v]) => Number.isFinite(+v)).map(([k, v]) => [k, +v]));
  const haveViews = (await redis.hgetall(KEYS.views)) || {};
  const outViews = Object.fromEntries(Object.entries(views).filter(([k]) => overwrite || haveViews[k] == null));
  report.views = { backup: Object.keys(views).length, write: Object.keys(outViews).length };
  log(`views: ${report.views.backup} in backup, ${report.views.write} to write`);
  if (write && Object.keys(outViews).length) await redis.hset(KEYS.views, outViews);

  /* hidden programs: overwrite = exactly the backup's set */
  const hidden = [...new Set((b.hidden || []).map(String))];
  report.hidden = { backup: hidden.length, mode: overwrite ? "replace" : "add" };
  log(`hidden programs: ${hidden.length} (${report.hidden.mode})`);
  if (write) {
    if (overwrite) await redis.del(KEYS.hidden);
    if (hidden.length) await redis.sadd(KEYS.hidden, ...hidden);
  }

  /* Blob URLs a failed delete left behind, so blobs.cleanup can still find them */
  const orphans = [...new Set((b.orphanBlobs || []).map(String))];
  report.orphanBlobs = { backup: orphans.length, mode: overwrite ? "replace" : "add" };
  log(`orphan blobs: ${orphans.length} (${report.orphanBlobs.mode})`);
  if (write) {
    if (overwrite) await redis.del(KEYS.orphans);
    if (orphans.length) await redis.sadd(KEYS.orphans, ...orphans);
  }

  /* audit log, newest first: overwrite = the backup's log; merge = both, without duplicates, the last 200 */
  const fromBackup = (b.audit || []).map(parse);
  const mine = overwrite ? [] : ((await redis.lrange(KEYS.audit, 0, -1)) || []).map(parse);
  const key = (e) => `${e.at}|${e.action}|${e.target}`, seen = new Set();
  const merged = [...mine, ...fromBackup].filter((e) => e?.at && !seen.has(key(e)) && seen.add(key(e)))
    .sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, AUDIT_MAX);
  report.audit = { backup: fromBackup.length, result: merged.length };
  log(`audit log: ${fromBackup.length} in backup, ${merged.length} after restore`);
  if (write) {
    await redis.del(KEYS.audit);
    if (merged.length) await redis.rpush(KEYS.audit, ...merged);
  }
  return report;
}
