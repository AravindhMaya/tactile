import assert from "node:assert/strict";
import { test } from "node:test";
import { step, type Glide, clampMinutes } from "./turner.ts";

function rest(start: Glide) {
  let g = { ...start, done: false };
  for (let i = 0; i < 500 && !g.done; i++) g = step(g);
  assert.ok(g.done);
  return g.position;
}

test("a flick glides on and rests on a whole minute", () => {
  const at = rest({ position: 5, speed: 1, target: null });
  assert.ok(at > 10 && Number.isInteger(at));
});
test("it never leaves 0 to 99", () => {
  assert.equal(rest({ position: 2, speed: -2.5, target: null }), 0);
  assert.equal(rest({ position: 98, speed: 2.5, target: null }), 99);
});
test("a key press settles on its target", () => {
  assert.equal(rest({ position: 5, speed: 0, target: 6 }), 6);
});

test("a minutes value that is not a number counts as zero", () => {
  assert.equal(clampMinutes(Number.NaN), 0);
});
