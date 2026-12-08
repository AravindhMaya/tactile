import assert from "node:assert/strict";
import { test } from "node:test";
import { formatTime } from "./time.ts";

test("shows minutes up to 99, then hours", () => {
  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(5999), "99:59");
  assert.equal(formatTime(6000), "01:40:00");
  assert.equal(formatTime(65, true), "00:01:05");
});
