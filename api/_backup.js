// The registry snapshot shared by the admin's "Download backup" and the automatic backup (/api/backup):
// every record, plus a manifest of the attached files with their SHA-256, and a SHA-256 over the whole snapshot
// so a damaged or edited backup is refused on restore.
import { K } from "./_lib.js";
import { digest } from "../src/core/canon.js";
export { digest };

const parse = (x) => (typeof x === "string" ? JSON.parse(x) : x);
const AUDIT_MAX = 200;

export async function snapshot(redis) {
  const [programs, creds, views, hidden, feedback, log, orphans, sha] = await Promise.all([
    redis.hgetall(K.prog), redis.hgetall(K.cred), redis.hgetall(K.views), redis.smembers(K.hidden), redis.hgetall(K.feedback),
    redis.lrange(K.audit, 0, AUDIT_MAX - 1), redis.smembers(K.orphans), redis.hgetall(K.filesha),
  ]);
  const list = Object.values(creds || {}).map(parse);
  const sums = sha || {};
  const snap = {
    format: "credentials-registry-backup", version: 2, exportedAt: new Date().toISOString(),
    programs: Object.values(programs || {}).map(parse), creds: list, views: views || {}, hidden: hidden || [],
    feedback: Object.values(feedback || {}).map(parse), audit: (log || []).map(parse), orphanBlobs: orphans || [],
    /* the manifest: which credential has which file, and its checksum when the registry knows it */
    files: list.filter((c) => c.file).map((c) => ({ id: c.id, url: c.file, sha256: parse(sums[c.file])?.sha256 || "", size: parse(sums[c.file])?.size || 0 })),
  };
  snap.integrity = digest(snap);
  return snap;
}
