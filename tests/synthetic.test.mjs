// Seven end-to-end scenarios run against the real API handlers with an in-memory store and synthetic people
// (no real names, e-mails or files). Nothing reaches the network: Blob deletes go to a recorder.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { memoryRedis, call } from "./_store.mjs";

const store = memoryRedis();
const deleted = [];
globalThis.__CV_REDIS = store;
globalThis.__CV_BLOB_DEL = async (urls) => { deleted.push(...[].concat(urls)); };
process.env.ADMIN_SETUP_SECRET = "synthetic-setup-secret";
process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_SYNTH_x"; /* only its store id is used: files must be under synth.public.blob… */

let admin, verify, toBulk, invalidCsv, validate, token;
const BLOB = "https://synth.public.blob.vercel-storage.com/certs/SYNTHA";
const A = async (action, extra = {}) => call(admin, { body: { action, ...extra }, headers: { cookie: `cv_admin=${encodeURIComponent(token)}` } });
const V = async (id, ip) => call(verify, { method: "GET", query: { id }, ip });
const sheet = (rows) => [["Full Name", "Program", "Grade", "Issue Date"], ...rows];

before(async () => {
  ({ default: admin } = await import("../api/admin.js"));
  ({ default: verify } = await import("../api/verify.js"));
  ({ toBulk, invalidCsv } = await import("../src/core/files.js"));
  ({ validate } = await import("../src/core/id.js"));
  const s = await call(admin, { body: { action: "setup", password: "synthetic-password-1", setupSecret: "synthetic-setup-secret" } });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  /* the session comes back only as an HttpOnly cookie, never in the body */
  assert.equal(s.body.token, undefined);
  assert.match(String(s.headers["set-cookie"]), /HttpOnly; Secure; SameSite=Strict/);
  token = decodeURIComponent(/cv_admin=([^;]+)/.exec(s.headers["set-cookie"])[1]);
  assert.equal((await A("program.save", { program: { id: "SYNTHA", title: "Synthetic Training A" } })).status, 200);
});

const one = async (name, score, extra = {}) => (await A("creds.import", { program: "SYNTHA", rows: [{ name, score }], ...extra })).body.created[0];

test("1 · normal: a new credential verifies, privately by default, with its provenance kept off the public view", async () => {
  const c = await one("Test Person One", 94, { source: "manual" });
  assert.equal(validate(c.id), "ok");
  const r = await V(c.id);
  assert.equal(r.status, 200);
  const p = r.body.credential;
  assert.equal(p.name, "Test Person One");
  assert.equal(p.revoked, false);
  assert.equal(p.score, undefined, "grade private by default");
  assert.equal(p.tier, "verified", "tier hidden with the grade");
  for (const k of ["email", "source", "createdAt", "updatedAt", "fileAttachedAt", "showGrade"]) assert.ok(!(k in p), `${k} must not be public`);
  const raw = (await store.hgetall("cv:cred"))[c.id];
  assert.equal(raw.source, "manual");
  assert.ok(raw.createdAt && raw.updatedAt);
});

test("2 · duplicate ID: a sheet naming the same person twice refuses the second row; generated IDs never repeat", async () => {
  const people = toBulk(sheet([["Test Person Two", "Synthetic Training A", "88", "01.12.2026"], ["Test  Person Two", "Synthetic Training A", "91", "01.12.2026"]]), [{ id: "SYNTHA", title: "Synthetic Training A" }]);
  assert.deepEqual(people.map((p) => p.why), ["", "dup"]);
  const csv = invalidCsv(sheet([]).concat(people.map((p) => p.src)), people, (k) => `reason:${k}`);
  assert.match(csv, /Error Reason/);
  assert.match(csv, /reason:dup/);
  const ids = (await A("creds.import", { program: "SYNTHA", rows: Array.from({ length: 300 }, (_, i) => ({ name: `Synthetic Person ${i}`, score: 70 })) })).body.created.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("3 · revoked: the page says revoked; the reason only if published", async () => {
  const c = await one("Test Person Three", 75);
  await A("cred.revoke", { id: c.id, reason: "synthetic reason" });
  let p = (await V(c.id)).body.credential;
  assert.equal(p.revoked, true);
  assert.equal(p.reason, "");
  await A("cred.revoke", { id: c.id, reason: "synthetic public reason", reasonPublic: true });
  p = (await V(c.id)).body.credential;
  assert.equal(p.reason, "synthetic public reason");
  await A("cred.restore", { id: c.id });
  assert.equal((await V(c.id)).body.credential.revoked, false);
});

test("4 · missing PDF: no file means no link; a hidden file is not shown either", async () => {
  const c = await one("Test Person Four", 82);
  assert.equal((await V(c.id)).body.credential.file, "");
  const url = `${BLOB}/${c.id}-a1.pdf`;
  assert.equal((await A("files.attach", { pairs: [{ id: c.id, file: url }] })).body.attached, 1);
  /* the public sees a short-lived signed /f/ link, never the storage URL */
  const link = (await V(c.id)).body.credential.file;
  assert.match(link, new RegExp(`^/f/${c.id}\\.pdf\\?e=\\d+&s=[A-Za-z0-9_-]+$`));
  assert.ok(!link.includes("blob.vercel-storage.com"));
  assert.equal((await store.hgetall("cv:cred"))[c.id].file, url);
  assert.ok((await store.hgetall("cv:cred"))[c.id].fileAttachedAt);
  await A("cred.update", { id: c.id, patch: { showFile: false } });
  assert.equal((await V(c.id)).body.credential.file, "");
});

test("5 · invalid calendar date: refused by the API and flagged in a sheet", async () => {
  const r = await A("creds.import", { program: "SYNTHA", rows: [{ name: "Test Person Five", score: 90 }], issued: "2026-02-30" });
  assert.equal(r.status, 400);
  const people = toBulk(sheet([["Test Person Five", "Synthetic Training A", "90", "31.02.2026"]]), [{ id: "SYNTHA", title: "Synthetic Training A" }], "2026-12-01");
  assert.equal(people[0].why, "date", "a wrong date is not replaced by the fallback");
});

test("6 · 500-row bulk validation: valid rows pass, broken ones are named with their row", async () => {
  const rows = Array.from({ length: 500 }, (_, i) => [`Synthetic Bulk ${i}`, "Synthetic Training A", String(50 + (i % 50)), "14.12.2026"]);
  rows[10][2] = "150"; rows[20][0] = ""; rows[30][3] = "2026-99-99"; rows[40][1] = "Unknown Course";
  const people = toBulk(sheet(rows), [{ id: "SYNTHA", title: "Synthetic Training A" }]);
  const bad = people.filter((p) => !p.ok);
  assert.equal(people.filter((p) => p.ok).length, 496);
  assert.deepEqual(bad.map((p) => [p.line, p.why]), [[12, "grade"], [22, "name"], [32, "date"], [42, "program"]], "sheet row numbers, header = row 1");
  assert.equal(people.length, 500);
  const created = (await A("creds.import", { program: "SYNTHA", rows: people.filter((p) => p.ok).map((p) => ({ name: p.name, score: p.grade })), issued: "2026-12-14", source: "bulk-import" })).body.created;
  assert.equal(created.length, 496);
  assert.ok(created.every((c) => validate(c.id) === "ok"));
});

test("7 · batch rollback: a failed upload puts every credential back and deletes only the unused new files", async () => {
  const x = await one("Test Person Seven", 80), y = await one("Test Person Eight", 85);
  const old = `${BLOB}/${x.id}-old.pdf`;
  await A("files.attach", { pairs: [{ id: x.id, file: old }] });
  deleted.length = 0;
  const batchId = "synthetic-batch-0001";
  const r = await A("files.attach", { batchId, pairs: [{ id: x.id, file: `${BLOB}/${x.id}-new.pdf` }, { id: y.id, file: `${BLOB}/${y.id}-new.pdf` }] });
  assert.equal(r.body.attached, 2);
  assert.ok(await store.hgetall(`cv:batch:${batchId}`), "snapshot saved before the change");
  const rb = await A("files.rollbackBatch", { batchId, urls: [`${BLOB}/${x.id}-new.pdf`, `${BLOB}/${y.id}-new.pdf`] });
  assert.equal(rb.body.reverted, 2);
  assert.equal((await store.hgetall("cv:cred"))[x.id].file, old, "previous file back");
  assert.match((await V(x.id)).body.credential.file, /^\/f\//);
  assert.equal((await V(y.id)).body.credential.file, "", "had none, has none again");
  assert.deepEqual(deleted.sort(), [`${BLOB}/${x.id}-new.pdf`, `${BLOB}/${y.id}-new.pdf`].sort());
  assert.ok(!deleted.includes(old), "the file still in use is never deleted");
  assert.equal(await store.hgetall(`cv:batch:${batchId}`), null, "snapshot gone");
});
