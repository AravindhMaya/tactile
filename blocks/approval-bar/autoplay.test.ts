import assert from "node:assert/strict";
import { test } from "node:test";
import { SCRIPT } from "./autoplay.ts";

test("the loop shows each live state and only presses while pending", () => {
  const seen = new Set(SCRIPT.map((b) => b.status));
  for (const s of ["loading", "pending", "running", "done", "denied", "failed"] as const) assert.ok(seen.has(s), s);
  assert.ok(SCRIPT.every((b) => !b.press || b.status === "pending"));
});
