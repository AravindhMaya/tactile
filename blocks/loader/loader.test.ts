import assert from "node:assert/strict";
import { test } from "node:test";
import { toForm, toSize, toSpeed } from "./limits.ts";
import { SWINGS, tetherPoints, toSwing } from "./tether.ts";
import { SHAPES, TAU, TURNS_PER_LAP, dotAngle, dotRadius, easeTurn, easedTurns, project, pulsePhase, pulseWeight, shapePoint, toDots, toMotion, toShape, toTail, trailPoints, tumble, type Vec } from "./trails.ts";
import { MIN_SHOW_MS, SHOW_AFTER_MS, remaining, toDelay, toMinShow } from "./timing.ts";

test("size and speed are clamped, and unknown input is safe", () => {
  assert.equal(toSize(NaN), 80);
  assert.equal(toSize(-5), 16);
  assert.equal(toSize(9999), 160);
  assert.equal(toSize("big"), 80);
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

test("tumble: six quarter turns return to the start, and a turn never changes a dot's distance", () => {
  const p: Vec = [12, -7, 20];
  const home = tumble(p, 0);
  tumble(p, 6).forEach((v, i) => assert.ok(Math.abs(v - (home[i] ?? NaN)) < 1e-9));
  tumble(p, -6).forEach((v, i) => assert.ok(Math.abs(v - (home[i] ?? NaN)) < 1e-9));
  for (const turns of [0.3, 1.5, 2.9, 5.99, -2.4]) assert.ok(Math.abs(Math.hypot(...tumble(p, turns)) - Math.hypot(...p)) < 1e-9);
});

test("tumble: a quarter turn about Y sends x to z", () => {
  const [x, y, z] = tumble([10, 0, 0], 1);
  assert.ok(Math.abs(x) < 1e-9 && Math.abs(y) < 1e-9 && Math.abs(z + 10) < 1e-9);
});

test("easing: exact at each whole turn, settles, and never jumps", () => {
  assert.equal(easeTurn(0), 0);
  assert.equal(easeTurn(1), 1);
  assert.equal(easedTurns(3), 3);
  assert.ok(Math.abs(easedTurns(2.9999999) - 3) < 1e-6);
  assert.ok(Math.abs(easedTurns(3.0000001) - 3) < 1e-6);
  assert.equal(easedTurns(NaN), 0);
  let top = 0;
  for (let u = 0; u <= 1; u += 0.01) top = Math.max(top, easeTurn(u));
  assert.ok(top > 1 && top < 1.08, "a small overshoot, then settles");
  assert.ok(easeTurn(0.5) > 0.7, "most of the turn is done by the middle");
});

test("tumble trails join the same head as a steady trail", () => {
  const still = trailPoints("wavy", 1, 4, 0.2, 33, 12, "chase");
  const turning = trailPoints("wavy", 1, 4, 0.2, 33, 12, "tumble");
  assert.equal(turning.length, still.length);
  const head = project(tumble(shapePoint("wavy", dotAngle(1, 4, 0.2)), easedTurns(0.2 * TURNS_PER_LAP)));
  assert.deepEqual(turning[0], head);
  for (const p of turning) assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && p.scale > 0.6 && p.scale < 1.6);
});

test("pulse stays between 0 and 1, travels along the thread, and speeds up while turning", () => {
  for (let a = 0; a <= 1; a += 0.05) for (let ph = 0; ph < 1; ph += 0.1) assert.ok(pulseWeight(a, ph) >= 0 && pulseWeight(a, ph) <= 1);
  assert.equal(pulseWeight(0.4, 0.4), 1);
  assert.ok(pulsePhase(0.3, 0, 0, 4) >= 0 && pulsePhase(0.3, 0, 0, 4) < 1);
  assert.notEqual(pulsePhase(0.3, 0, 0, 4), pulsePhase(0.3, 1, 0, 4));
  assert.equal(toMotion("nope"), "chase");
  assert.equal(toMotion("tumble"), "tumble");
});

test("tether: sweep and tripod repeat every lap, so the loop never jumps", () => {
  for (const swing of ["sweep", "tripod"] as const)
    for (const n of [3, 4]) {
      const a = tetherPoints(swing, n, 0.37);
      const b = tetherPoints(swing, n, 1.37);
      assert.equal(a.length, n);
      a.forEach((p, i) => p.forEach((v, k) => assert.ok(Math.abs(v - (b[i]?.[k] ?? NaN)) < 1e-9, `${swing} repeats`)));
    }
});

test("tether: every swing keeps its threads between 18 and 36 units, so dots stay in view", () => {
  for (const swing of SWINGS)
    for (let lap = 0; lap < 3; lap += 0.07)
      for (const p of tetherPoints(swing, 5, lap)) {
        const length = Math.hypot(...p);
        assert.ok(length > 18 && length < 36, `${swing} ${length}`);
      }
});

test("tether: dots hang in different directions, and bad input is safe", () => {
  const dots = tetherPoints("tripod", 4, 0.1);
  for (let i = 0; i < dots.length; i++) for (let j = i + 1; j < dots.length; j++) assert.ok(Math.hypot(...(dots[i] as Vec).map((v, k) => v - ((dots[j] as Vec)[k] ?? 0))) > 10);
  assert.equal(toSwing("nope"), "sweep");
  assert.equal(toSwing("free"), "free");
  assert.equal(tetherPoints("sweep", NaN, NaN).length, 4);
  assert.equal(tetherPoints("free", 99, Infinity).length, 5);
  assert.equal(toForm("tether"), "tether");
  assert.equal(toForm(7), "chase");
});
