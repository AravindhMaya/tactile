import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTime, parseTime, rollDistance, toColumns } from "./time.ts";

test("formats and parses", () => {
  assert.equal(formatTime(3725), "01:02:05");
  assert.equal(parseTime("01:02:05"), 3725);
  assert.equal(parseTime("1:99"), null);
  assert.equal(parseTime("abc"), null);
});
test("columns add back up to the time", () => {
  assert.equal(toColumns(359999).reduce((s, c) => s + c.digit * c.weight, 0), 359999);
});
test("digits roll the natural way", () => {
  assert.equal(rollDistance(9, 0, 10, 1), 1);
  assert.equal(rollDistance(0, 9, 10, -1), -1);
});
