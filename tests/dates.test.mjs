import { test } from "node:test";
import assert from "node:assert/strict";
import { isValidCalendarDate } from "../src/core/dates.js";
import { toIsoDate } from "../src/core/files.js";

test("real calendar days pass", () => {
  for (const d of ["2026-12-21", "2026-01-31", "2026-02-28", "2028-02-29", "2000-02-29", "2026-04-30", "2026-12-31"]) assert.ok(isValidCalendarDate(d), d);
});

test("days that do not exist are refused", () => {
  for (const d of ["2026-99-99", "2026-02-30", "2026-02-29", "1900-02-29", "2100-02-29", "2026-04-31", "2026-13-01", "2026-00-10", "2026-06-00", "2026-6-1", "21.12.2026", "", null, "2026-12-21T00:00"])
    assert.ok(!isValidCalendarDate(d), String(d));
});

test("sheet dates are converted, impossible ones dropped", () => {
  assert.equal(toIsoDate("14.12.2026"), "2026-12-14");
  assert.equal(toIsoDate("2026-2-3"), "2026-02-03");
  assert.equal(toIsoDate("31.02.2026"), "");
  assert.equal(toIsoDate("2026-99-99"), "");
  assert.equal(toIsoDate("46000"), "2025-12-09"); /* an Excel serial day */
});
