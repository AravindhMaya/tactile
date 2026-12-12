import assert from "node:assert/strict";
import { test } from "node:test";
import { ARC, ARC_HEIGHT, BOX, FORMS, ORBIT, ORBIT_RADIUS, toForm, toSize, toSpeed } from "./forms.ts";
import { SHAPES, TAU, dotAngle, dotRadius, project, shapePoint, toDots, toShape, toTail, trailPoints } from "./trails.ts";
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
  assert.deepEqual([...FORMS], ["arc", "orbit", "trails"]);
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

test("every shape is a closed loop that stays inside the world", () => {
  for (const shape of SHAPES) {
    const a = shapePoint(shape, 0.7);
    const b = shapePoint(shape, 0.7 + TAU);
    a.forEach((v, i) => assert.ok(Math.abs(v - (b[i] ?? NaN)) < 1e-9, `${shape} closes`));
    for (let u = 0; u < TAU; u += 0.1) for (const v of shapePoint(shape, u)) assert.ok(Math.abs(v) <= 45, `${shape} stays near the centre`);
  }
});

test("near points are larger than far ones", () => {
  assert.ok(project([0, 0, -30]).scale > 1);
  assert.ok(project([0, 0, 30]).scale < 1);
  assert.equal(project([10, 5, 0]).x, 10);
});

test("dots are spaced evenly round the loop", () => {
  for (const n of [2, 3, 4, 5]) {
    const gaps = Array.from({ length: n }, (_, i) => dotAngle((i + 1) % n, n, 0.3) - dotAngle(i, n, 0.3));
    gaps.slice(0, -1).forEach((g) => assert.ok(Math.abs(g - TAU / n) < 1e-9));
  }
});

test("a trail runs from the dot back along its path", () => {
  const points = trailPoints("wavy", 0, 4, 0.2, 33, 20);
  assert.equal(points.length, 21);
  const head = project(shapePoint("wavy", dotAngle(0, 4, 0.2)));
  assert.deepEqual(points[0], head);
});

test("trail input is clamped and unknown input is safe", () => {
  assert.equal(toShape("nope"), "wavy");
  assert.equal(toShape("crown"), "crown");
  assert.equal(toDots(NaN), 4);
  assert.equal(toDots(1), 2);
  assert.equal(toDots(99), 5);
  assert.equal(toDots(3.4), 3);
  assert.equal(toTail(0), 10);
  assert.equal(toTail(Infinity), 33);
  assert.equal(dotRadius(NaN, 1), 4);
  assert.equal(dotRadius(99, 1), 12);
});
