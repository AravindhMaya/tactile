import assert from "node:assert/strict";
import { test } from "node:test";
import { ARC, ARC_HEIGHT, BOX, FORMS, ORBIT, ORBIT_RADIUS, toForm, toSize, toSpeed } from "./forms.ts";
import { MIN_SHOW_MS, SHOW_AFTER_MS, remaining, toDelay, toMinShow } from "./timing.ts";

const at = <T,>(list: readonly T[], i: number): T => {
  const item = list[i];
  if (item === undefined) throw new Error(`no item ${i}`);
  return item;
};

test("arc dots stay inside the box and differ in size", () => {
  for (const d of ARC) {
    assert.ok(d.x >= 0 && d.x + d.size <= BOX, "inside the width");
    assert.ok(d.y >= 0 && d.y + d.size <= ARC_HEIGHT, "inside the height");
  }
  assert.equal(new Set(ARC.map((d) => d.size)).size, ARC.length);
  assert.ok(at(ARC, 1).y < at(ARC, 0).y && at(ARC, 1).y < at(ARC, 2).y, "the middle dot sits highest");
});

test("orbit dots taper and fade along the trail", () => {
  for (let i = 1; i < ORBIT.length; i++) {
    const [dot, before] = [at(ORBIT, i), at(ORBIT, i - 1)];
    assert.ok(dot.size < before.size);
    assert.ok(dot.opacity < before.opacity);
    assert.ok(dot.delay > before.delay);
  }
  assert.ok(ORBIT_RADIUS + at(ORBIT, 0).size / 2 <= BOX / 2, "the ring fits the box");
});

test("unknown input is safe", () => {
  assert.deepEqual([...FORMS], ["arc", "orbit"]);
  assert.equal(toForm("orbit"), "orbit");
  assert.equal(toForm("nope"), "arc");
  assert.equal(toForm(undefined), "arc");
  assert.equal(toSize(NaN), 48);
  assert.equal(toSize(-5), 16);
  assert.equal(toSize(9999), 160);
  assert.equal(toSize("big"), 48);
  assert.equal(toSpeed(0), 0.4);
  assert.equal(toSpeed(Infinity), 1.4);
  assert.equal(toSpeed(2), 2);
});

test("a loader shown at t=1000 stays until t=1400", () => {
  assert.equal(remaining(1100, 1000, MIN_SHOW_MS), 300);
  assert.equal(remaining(1400, 1000, MIN_SHOW_MS), 0);
  assert.equal(remaining(5000, 1000, MIN_SHOW_MS), 0);
});

test("timing never goes negative or NaN", () => {
  assert.equal(remaining(NaN, 0, 400), 0);
  assert.equal(remaining(0, 0, NaN), 0);
  assert.equal(toDelay(-1), SHOW_AFTER_MS);
  assert.equal(toDelay(NaN), SHOW_AFTER_MS);
  assert.equal(toDelay(0), 0);
  assert.equal(toMinShow("x"), MIN_SHOW_MS);
});
