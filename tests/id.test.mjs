// node --test   (or: npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { ALPHA, makeId, validate, normalize, checkChar, lookupable, _damm } from "../src/core/id.js";

const PREFIXES = ["WELLOPS", "ROBOTICS", "AGENTIC", "ANSYS", "POLYMER", "W2R", "MECAREERS", "DRILLNOVA", "SYF"];
/* a fixed pseudo-random source, so every run checks the same IDs */
const rng = (seed) => () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
const ids = (() => { const r = rng(2026), out = []; for (const p of PREFIXES) for (let i = 0; i < 400; i++) out.push(makeId(p, r)); return out; })();
const parts = (id) => { const [p, a, b] = id.split("-"); return [p, a + b]; };
const join = (p, code) => `${p}-${code.slice(0, 4)}-${code.slice(4)}`;

test("the algebra: every single change and every neighbour swap changes the result (all 32×32×32 cases)", () => {
  const { step, times } = _damm;
  for (let i = 0; i < 32; i++) {
    assert.equal(new Set(ALPHA.split("").map((_, d) => step(i, d))).size, 32, "a row is a permutation");
    for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) if (x !== y) {
      assert.notEqual(step(step(i, x), y), step(step(i, y), x), `swap ${x},${y} after ${i}`);
    }
  }
  assert.equal(new Set(Array.from({ length: 32 }, (_, v) => times(v))).size, 32, "multiplying by x is a bijection");
});

test("every generated ID passes", () => {
  for (const id of ids) assert.equal(validate(id), "ok", id);
  assert.equal(ids.length, PREFIXES.length * 400);
});

test("every single-character change in the code is caught", () => {
  let n = 0;
  for (const id of ids) {
    const [p, code] = parts(id);
    for (let pos = 0; pos < 8; pos++) for (const ch of ALPHA) {
      if (ch === code[pos]) continue;
      const bad = join(p, code.slice(0, pos) + ch + code.slice(pos + 1));
      assert.notEqual(validate(bad), "ok", `${id} -> ${bad}`); n++;
    }
  }
  assert.equal(n, ids.length * 8 * 31);
});

test("every swap of two neighbouring characters in the code is caught", () => {
  let n = 0;
  for (const id of ids) {
    const [p, code] = parts(id);
    for (let pos = 0; pos < 7; pos++) {
      if (code[pos] === code[pos + 1]) continue;
      const sw = code.slice(0, pos) + code[pos + 1] + code[pos] + code.slice(pos + 2);
      assert.notEqual(validate(join(p, sw)), "ok", `${id} swap at ${pos}`); n++;
    }
  }
  assert.ok(n > ids.length * 6);
});

test("the example from the brief: WELLOPS-00A0-000? vs WELLOPS-0GA0-000?", () => {
  const good = join("WELLOPS", "00A0000" + checkChar("WELLOPS", "00A0000"));
  assert.equal(validate(good), "ok");
  assert.notEqual(validate(good.replace("WELLOPS-00A0", "WELLOPS-0GA0")), "ok");
});

test("wrong formats are refused", () => {
  for (const bad of ["", "WELLOPS", "WELLOPS-0X96", "WELLOPS-0X96-QHA", "WELLOPS-0X96-QHA77", "W-0X96-QHA7", "TOOLONGPREFIX1-0X96-QHA7",
    "WELLOPS-0X96-QHAI", "WELLOPS-0X96-QHAU", "WELLOPS 0X96 QHA7!", "WELLOPS--0X96-QHA7", "<script>-0X96-QHA7"]) {
    assert.equal(validate(bad), "format", JSON.stringify(bad));
  }
});

test("look-alikes and spacing are fixed before checking", () => {
  const id = ids[0], [p, code] = parts(id);
  assert.equal(normalize(` ${p.toLowerCase()} ${code.slice(0, 4).toLowerCase()} ${code.slice(4).toLowerCase()} `), id);
});

test("IDs made with the old check still reach the registry, marked legacy", () => {
  for (const old of ["WELLOPS-0X96-QHA7", "ROBOTICS-0E91-VDGK", "AGENTIC-BPP1-NEXA"]) {
    assert.equal(validate(old), "legacy", old);
    assert.ok(lookupable(validate(old)));
  }
  assert.ok(!lookupable("typo") && !lookupable("format"));
});
