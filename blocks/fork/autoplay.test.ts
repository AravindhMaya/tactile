import assert from "node:assert/strict";
import { test } from "node:test";
import { next, SCRIPT } from "./autoplay.ts";
import { SAMPLES } from "./samples.ts";
import { optionsOf, recommendedIds } from "./logic.ts";

test("the script loops back to its first beat", () => {
  assert.equal(next(SCRIPT.length - 1), 0);
  assert.equal(next(0), 1);
});

test("every beat points at a real sample and real options", () => {
  for (const beat of SCRIPT) {
    const ids = optionsOf(SAMPLES[beat.sample]).map((o) => o.id);
    for (const id of beat.selected ?? []) assert.ok(ids.includes(id), `${beat.sample}: ${id}`);
    assert.ok(beat.ms > 0);
  }
});

test("every sample has a recommendation or a suggestion to start from", () => {
  for (const sample of Object.values(SAMPLES)) assert.ok(recommendedIds(sample).length > 0 || sample.suggestion);
});
