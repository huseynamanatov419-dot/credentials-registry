// The full backup round trip with files: build → encrypt → verify; damage, wrong passphrase and missing files fail.
import { test } from "node:test";
import assert from "node:assert/strict";
import { build, verify, encrypt, decrypt } from "../scripts/backup-core.mjs";
import { digest, sha256 } from "../src/core/canon.js";
import { restore } from "../scripts/restore-core.mjs";

const pdf = (s) => Buffer.from(`%PDF-1.4 ${s} %%EOF`);
const PASS = "a-long-test-passphrase-123";
function data(withSha = true) {
  const a = pdf("A"), b = pdf("B");
  const snapshot = {
    format: "credentials-registry-backup", version: 2, exportedAt: "2026-12-24T00:00:00Z",
    programs: [{ id: "BK", title: "Backup" }], creds: [{ id: "BK-AAAA-AAAA", file: "https://s.public.blob.vercel-storage.com/certs/BK/BK-AAAA-AAAA-x.pdf", v: 1 }, { id: "BK-BBBB-BBBB", file: "https://s.public.blob.vercel-storage.com/certs/BK/BK-BBBB-BBBB-y.pdf", v: 1 }],
    views: {}, hidden: [], feedback: [{ id: "f", message: "hi" }], audit: [{ at: "x", action: "a", target: "t" }], orphanBlobs: [],
    files: [{ id: "BK-AAAA-AAAA", url: "https://s.public.blob.vercel-storage.com/certs/BK/BK-AAAA-AAAA-x.pdf", sha256: withSha ? sha256(a) : "" }, { id: "BK-BBBB-BBBB", url: "https://s.public.blob.vercel-storage.com/certs/BK/BK-BBBB-BBBB-y.pdf", sha256: withSha ? sha256(b) : "" }],
  };
  snapshot.integrity = digest(snapshot);
  return { input: { snapshot, links: { "BK-AAAA-AAAA": "/f/a", "BK-BBBB-BBBB": "/f/b" } }, bytes: { "/f/a": a, "/f/b": b } };
}

test("backup: files and records go in, every checksum is verified, and the records restore", async () => {
  const d = data();
  const { buffer, report } = await build(d.input, async (l) => d.bytes[l], PASS);
  assert.equal(report.files, 2);
  assert.equal(report.verified, true);
  const v = await verify(buffer, PASS);
  assert.equal(v.files.get("files/BK-AAAA-AAAA.pdf").toString(), d.bytes["/f/a"].toString());
  /* the snapshot restores into an empty store */
  const m = new Map();
  const r = { async hgetall(k) { return m.get(k) || null; }, async hset(k, o) { m.set(k, { ...(m.get(k) || {}), ...o }); }, async del(k) { m.delete(k); }, async sadd() {}, async lrange() { return []; }, async rpush(k, ...x) { m.set(k, x); } };
  await restore(r, v.snapshot, { write: true });
  assert.ok(m.get("cv:cred")["BK-AAAA-AAAA"]);
  assert.ok(m.get("cv:feedback").f);
});

test("backup: a changed file, a missing file, a wrong passphrase or a damaged archive all fail", async () => {
  const d = data();
  await assert.rejects(build(d.input, async (l) => (l === "/f/b" ? pdf("CHANGED") : d.bytes[l]), PASS), /checksum/);
  await assert.rejects(build(d.input, async () => Buffer.alloc(0), PASS), /empty/);
  await assert.rejects(build({ ...d.input, links: {} }, async (l) => d.bytes[l], PASS), /link/);
  const tampered = structuredClone(d.input); tampered.snapshot.creds[0].id = "X";
  await assert.rejects(build(tampered, async (l) => d.bytes[l], PASS), /checksum/);
  const { buffer } = await build(d.input, async (l) => d.bytes[l], PASS);
  await assert.rejects(verify(buffer, "wrong-passphrase-123456"), /passphrase|damaged/);
  const broken = Buffer.from(buffer); broken[broken.length - 5] ^= 0xff;
  await assert.rejects(verify(broken, PASS), /passphrase|damaged/);
  assert.throws(() => encrypt(Buffer.from("x"), "short"), /16/);
  assert.throws(() => decrypt(Buffer.from("nope"), PASS), /Not a registry backup/);
});
