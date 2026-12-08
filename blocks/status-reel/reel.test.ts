import assert from "node:assert/strict";
import { test } from "node:test";
import { clamp, place, step, type Glide } from "./reel.ts";
import { STATES, STATUS, elapsed, toState } from "./states.ts";

const run = (glide: Glide, last = 9) => {
  let next = { ...glide, done: false };
  for (let i = 0; i < 500 && !next.done; i++) next = step(next, last);
  return next;
};

test("a flick glides and rests on a whole label", () => {
  const end = run({ position: 2, speed: 0.5, target: null });
  assert.ok(end.done && Number.isInteger(end.position) && end.position > 2);
});

test("it never leaves the ends", () => {
  assert.equal(run({ position: 8.8, speed: 3, target: null }).position, 9);
  assert.equal(run({ position: 0.2, speed: -3, target: null }).position, 0);
  assert.equal(clamp(NaN, 9), 0);
  assert.equal(clamp(4, -1), 0);
});

test("the centre label is the largest and clearest", () => {
  assert.match(place(0).transform, /scale\(1\.350\)/);
  assert.equal(place(0).opacity, 1);
  assert.equal(place(5).opacity, 0);
});

test("every state has a label, and unknown input is safe", () => {
  for (const state of STATES) assert.ok(STATUS[state].label);
  assert.equal(toState("nope"), "queued");
  assert.equal(elapsed(75), "1m 15s");
});
