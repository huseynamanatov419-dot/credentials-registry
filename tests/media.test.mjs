// /api/media: placeholders without settings, Drive folders mapped to events, the store as a 10-minute cache,
// and the last good answer kept when Drive fails. Drive is a stub here; nothing leaves the process.
import test from "node:test";
import assert from "node:assert/strict";
import { memoryRedis } from "./_store.mjs";
import { driveConfig, slugOf, toItem, isEventFolder } from "../api/_media.js";
import { mediaFor } from "../src/lib/useEventMedia.js";
import handler from "../api/media.js";

const res = () => { const r = { headers: {}, code: 0, body: null }; r.setHeader = (k, v) => { r.headers[k] = v; }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };
const req = { headers: { "x-real-ip": "10.0.0.1" }, query: {} };
const ROOT = "rootFolder_1234567890";
const drive = (calls) => async (u) => {
  calls.push(String(u));
  const q = new URL(u).searchParams.get("q");
  const files = q.startsWith(`'${ROOT}'`)
    ? [{ id: "folderWellops_123", name: "WellOps" }, { id: "folderEmpty_12345", name: "drillnova" }]
    : q.startsWith("'folderWellops_123'")
      ? [{ id: "imgA_1234567890", name: "01.jpg", mimeType: "image/jpeg" }, { id: "vidB_1234567890", name: "02.mp4", mimeType: "video/mp4" }]
      : [];
  return { ok: true, json: async () => ({ files }) };
};

test("without Drive settings the answer is an empty map", async () => {
  assert.equal(driveConfig({}), null);
  assert.equal(driveConfig({ GOOGLE_DRIVE_API_KEY: "k", GOOGLE_DRIVE_EVENTS_FOLDER_ID: "bad id" }), null);
  const r = res();
  await handler(req, r, { config: () => null, redis: memoryRedis() });
  assert.deepEqual(r.body, { configured: false, media: {} });
});

test("folders become events, files become thumbnails, and the store answers the next ten minutes", async () => {
  const calls = [], store = memoryRedis(), deps = { config: () => ({ key: "k", root: ROOT }), redis: store, fetch: drive(calls) };
  const r = res();
  await handler(req, r, deps);
  assert.equal(r.code, 200);
  assert.deepEqual(Object.keys(r.body.media), ["wellops"]);
  const [a, ...rest] = r.body.media.wellops;
  assert.equal(rest.length, 0, "videos are never listed");
  assert.ok(calls.every((u) => !/video/.test(new URL(u).searchParams.get("q"))), "Drive is asked for images only");
  assert.equal(a.type, "image");
  assert.equal(a.thumbnailUrl, "https://drive.google.com/thumbnail?id=imgA_1234567890&sz=w1600");
  assert.equal(a.smallUrl, "https://drive.google.com/thumbnail?id=imgA_1234567890&sz=w480");
  assert.equal(a.viewUrl, "https://drive.google.com/file/d/imgA_1234567890/view");
  assert.match(r.headers["Cache-Control"], /s-maxage=600/);
  const n = calls.length, r2 = res();
  await handler(req, r2, deps);
  assert.equal(calls.length, n, "second call is served from the store");
  assert.deepEqual(r2.body.media, r.body.media);
});

test("when Drive fails the last good answer is kept", async () => {
  const store = memoryRedis();
  await store.set("cv:media:v4:last", { configured: true, media: { robotics: [toItem({ id: "x_123456789012", name: "a.png", mimeType: "image/png" })] } });
  const r = res();
  await handler(req, r, { config: () => ({ key: "k", root: ROOT }), redis: store, fetch: async () => ({ ok: false, status: 403 }) });
  assert.equal(r.code, 200);
  assert.deepEqual(Object.keys(r.body.media), ["robotics"]);
});

test("folder names match event addresses whatever their case or spacing", () => {
  assert.equal(slugOf(" Robotics "), "robotics");
  assert.equal(slugOf("Spring Workshop"), "spring-workshop");
});

test("Drive's own thumbnail link is used when it is a googleusercontent.com address, at the asked size", async () => {
  const { toItem } = await import("../api/_media.js");
  const a = toItem({ id: "imgA_1234567890", name: "a.jpg", mimeType: "image/jpeg", thumbnailLink: "https://lh3.googleusercontent.com/drive-storage/AbC123=s220" });
  assert.equal(a.thumbnailUrl, "https://lh3.googleusercontent.com/drive-storage/AbC123=s1600");
  assert.equal(a.smallUrl, "https://lh3.googleusercontent.com/drive-storage/AbC123=s480");
  const b = toItem({ id: "imgB_1234567890", name: "b.jpg", mimeType: "image/jpeg", thumbnailLink: "https://evil.example/x=s220" });
  assert.match(b.thumbnailUrl, /^https:\/\/drive\.google\.com\/thumbnail/);
});

test("board meetings, member photos, info sessions and careers are never events", () => {
  for (const n of ["IMechE new board member meeting photo", "IMechE new board member meeting video", "2026-2027 member photos", "Info session", "Career"])
    assert.equal(isEventFolder(slugOf(n)), false, n);
  for (const n of ["GeoStrike", "geostrike day 3", "f1 watch party", "Mechanical engineering bootcamp", "Robotics & Mechatronics", "Wellops: Subsurface to Surface"])
    assert.equal(isEventFolder(slugOf(n)), true, n);
});

test("an event finds its folder by exact name, or by a shortened name that only one folder starts with", () => {
  const media = { "robotics-&-mechatronics": [1], "geostrike": [2], "geostrike-day-5": [3], "ansys-software-engineering": [4] };
  assert.deepEqual(mediaFor(media, { id: "x", driveFolder: "Robotics &..." }), [1]);
  assert.deepEqual(mediaFor(media, { id: "x", driveFolder: "Ansys Software" }), [4]);
  assert.deepEqual(mediaFor(media, { id: "geostrike" }), [2]);
  assert.deepEqual(mediaFor(media, { id: "geostrike-day-5" }), [3]);
  assert.deepEqual(mediaFor(media, { id: "geo" }), []);
});

test("an event shows images only, its curated order, never more than ten, the group photo last", async () => {
  const { eventPhotos } = await import("../src/data/eventPhotos.js");
  const img = (i) => ({ id: "p" + i, type: "image" }), vid = { id: "v1", type: "video" };
  const many = [vid, ...Array.from({ length: 30 }, (_, i) => img(i))];
  const free = eventPhotos(many, { group: "p3", hide: ["p0"] });
  assert.equal(free.length, 10);
  assert.ok(free.every((m) => m.type === "image"));
  assert.equal(free.at(-1).id, "p3");
  assert.ok(!free.some((m) => m.id === "p0"));
  const picked = eventPhotos(many, { pick: ["p5", "v1", "p2", ...Array.from({ length: 20 }, (_, i) => "p" + (i + 6))] });
  assert.equal(picked.length, 10);
  assert.deepEqual(picked.slice(0, 2).map((m) => m.id), ["p5", "p2"]);
});
