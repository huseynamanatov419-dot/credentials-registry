// Without a store, sensitive limits fail closed and the admin API refuses to work; public lookups still answer.
import { test } from "node:test";
import assert from "node:assert/strict";
import { call } from "./_store.mjs";

for (const k of Object.keys(process.env)) if (/KV_REST|UPSTASH|REDIS/.test(k)) delete process.env[k];

test("no store: strict limits say 'limited', lenient ones allow; admin answers 503, verify still answers", async () => {
  const { limited } = await import("../api/_lib.js");
  assert.equal(await limited("login", "1.2.3.4", 8, 60, { strict: true }), true);
  assert.equal(await limited("verify", "1.2.3.4", 40, 60), false);
  const { default: admin } = await import("../api/admin.js");
  const r = await call(admin, { body: { action: "login", password: "x" } });
  assert.equal(r.status, 503);
  const { default: verify } = await import("../api/verify.js");
  assert.equal((await call(verify, { method: "GET", query: { id: "WELLOPS-0X96-QHAW" } })).status, 200);
});
