import { test } from "node:test";
import assert from "node:assert/strict";
import { restore, checkBackup, KEYS } from "../scripts/restore-core.mjs";

/* a small in-memory stand-in for the Upstash client: hashes, sets and lists */
function store(seed = {}) {
  const m = new Map(Object.entries(seed).map(([k, v]) => [k, v instanceof Set ? new Set(v) : Array.isArray(v) ? [...v] : { ...v }]));
  return {
    m,
    async hgetall(k) { const h = m.get(k); return h && Object.keys(h).length ? { ...h } : null; },
    async hset(k, o) { m.set(k, { ...(m.get(k) || {}), ...o }); return 1; },
    async del(k) { m.delete(k); return 1; },
    async sadd(k, ...x) { const s = m.get(k) || new Set(); x.forEach((v) => s.add(v)); m.set(k, s); return x.length; },
    async lrange(k) { return [...(m.get(k) || [])]; },
    async rpush(k, ...x) { m.set(k, [...(m.get(k) || []), ...x]); return x.length; },
  };
}
const backup = () => ({
  format: "credentials-registry-backup", version: 1, exportedAt: "2026-12-21T06:00:00.000Z",
  programs: [{ id: "WELLOPS", title: "WellOps (backup)" }, { id: "ANSYS", title: "ANSYS" }],
  creds: [{ id: "WELLOPS-AAAA-AAAA", name: "Backup Name" }, { id: "ANSYS-BBBB-BBBB", name: "Only In Backup" }],
  views: { "WELLOPS-AAAA-AAAA": 7, bad: "x" },
  hidden: ["POLYMER", "SYF"],
  orphanBlobs: ["https://x.public.blob.vercel-storage.com/certs/WELLOPS/A.pdf"],
  feedback: [{ id: "f1", message: "hello" }],
  audit: [{ at: "2026-12-20T10:00:00Z", action: "cred.create", target: "WELLOPS-AAAA-AAAA" }, { at: "2026-12-19T10:00:00Z", action: "program.save", target: "WELLOPS" }],
});
const current = () => store({
  [KEYS.prog]: { WELLOPS: { id: "WELLOPS", title: "WellOps (live)" } },
  [KEYS.cred]: { "WELLOPS-AAAA-AAAA": { id: "WELLOPS-AAAA-AAAA", name: "Live Name" }, "LIVE-CCCC-CCCC": { id: "LIVE-CCCC-CCCC", name: "Only Live" } },
  [KEYS.hidden]: new Set(["DRILLNOVA"]),
  [KEYS.orphans]: new Set(["https://x.public.blob.vercel-storage.com/certs/OLD/B.pdf"]),
  [KEYS.audit]: [{ at: "2026-12-21T09:00:00Z", action: "cred.update", target: "WELLOPS-AAAA-AAAA" }, { at: "2026-12-20T10:00:00Z", action: "cred.create", target: "WELLOPS-AAAA-AAAA" }],
});

test("a dry run writes nothing", async () => {
  const r = current(), before = JSON.stringify([...r.m].map(([k, v]) => [k, v instanceof Set ? [...v] : v]));
  const rep = await restore(r, backup());
  assert.equal(JSON.stringify([...r.m].map(([k, v]) => [k, v instanceof Set ? [...v] : v])), before);
  assert.equal(rep.credentials.write, 1);
});

test("merge adds what is missing and keeps live records", async () => {
  const r = current();
  await restore(r, backup(), { write: true });
  const creds = r.m.get(KEYS.cred);
  assert.equal(creds["WELLOPS-AAAA-AAAA"].name, "Live Name");
  assert.equal(creds["ANSYS-BBBB-BBBB"].name, "Only In Backup");
  assert.equal(creds["LIVE-CCCC-CCCC"].name, "Only Live");
  assert.equal(r.m.get(KEYS.prog).WELLOPS.title, "WellOps (live)");
  assert.deepEqual([...r.m.get(KEYS.hidden)].sort(), ["DRILLNOVA", "POLYMER", "SYF"]);
  assert.equal(r.m.get(KEYS.feedback).f1.message, "hello");
  assert.equal(r.m.get(KEYS.orphans).size, 2, "orphan URLs from the backup are added to the live ones");
  assert.deepEqual(r.m.get(KEYS.views), { "WELLOPS-AAAA-AAAA": 7 });
  const log = r.m.get(KEYS.audit);
  assert.equal(log.length, 3, "both histories, the shared entry once");
  assert.equal(log[0].action, "cred.update", "newest first");
});

test("overwrite: the backup wins, the hidden set is replaced, nothing else is deleted", async () => {
  const r = current();
  await restore(r, backup(), { write: true, overwrite: true });
  const creds = r.m.get(KEYS.cred);
  assert.equal(creds["WELLOPS-AAAA-AAAA"].name, "Backup Name");
  assert.equal(creds["LIVE-CCCC-CCCC"].name, "Only Live", "records the backup doesn't hold stay");
  assert.equal(r.m.get(KEYS.prog).WELLOPS.title, "WellOps (backup)");
  assert.deepEqual([...r.m.get(KEYS.hidden)].sort(), ["POLYMER", "SYF"], "DRILLNOVA is gone: the set was cleared first");
  assert.equal(r.m.get(KEYS.orphans).size, 1, "orphan set replaced too");
  assert.deepEqual(r.m.get(KEYS.audit).map((e) => e.action), ["cred.create", "program.save"]);
});

test("restored credentials get a fresh share-card version", async () => {
  const r = current(), before = Date.now();
  await restore(r, backup(), { write: true, overwrite: true });
  for (const id of ["WELLOPS-AAAA-AAAA", "ANSYS-BBBB-BBBB"]) assert.ok(r.m.get(KEYS.cred)[id].v >= before, id);
  assert.equal(r.m.get(KEYS.cred)["LIVE-CCCC-CCCC"].v, undefined, "records not in the backup are untouched");
});

test("the audit log never grows past 200", async () => {
  const r = current(), b = backup();
  b.audit = Array.from({ length: 300 }, (_, i) => ({ at: new Date(Date.UTC(2026, 0, 1) + i * 60000).toISOString(), action: "cred.update", target: `X${i}` }));
  await restore(r, b, { write: true });
  assert.equal(r.m.get(KEYS.audit).length, 200);
});

test("files that are not backups are refused", () => {
  assert.throws(() => checkBackup({ format: "something-else" }), /not a registry backup/);
  assert.throws(() => checkBackup({ format: "credentials-registry-backup", version: 9 }), /not supported/);
});
