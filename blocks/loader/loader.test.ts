import assert from "node:assert/strict";
import { test } from "node:test";
import { toForm, toSize, toSpeed } from "./limits.ts";
import { APPEAR_MS, LEAVE_MS, SLOW_MS, STAGES, look, toStage } from "./stage.ts";
import { SWINGS, tetherPoints, toSwing } from "./tether.ts";
import { SHAPES, TAU, dotAngle, dotRadius, project, pulsePhase, pulseWeight, shapePoint, toDots, toShape, toTail, trailPoints, type Vec } from "./trails.ts";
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

test("pulse stays between 0 and 1 and travels along the thread", () => {
  for (let a = 0; a <= 1; a += 0.05) for (let ph = 0; ph < 1; ph += 0.1) assert.ok(pulseWeight(a, ph) >= 0 && pulseWeight(a, ph) <= 1);
  assert.equal(pulseWeight(0.4, 0.4), 1);
  assert.ok(pulsePhase(0.3, 0, 4) >= 0 && pulsePhase(0.3, 0, 4) < 1);
  assert.notEqual(pulsePhase(0.3, 0, 4), pulsePhase(0.3, 1, 4));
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

test("stages: fade in from nothing, steady while working, slow down when long, and gather on the way out", () => {
  const start = look("appear", 0);
  assert.equal(start.alpha, 0);
  assert.ok(start.scale < 0.6);
  const grown = look("appear", APPEAR_MS);
  assert.equal(grown.alpha, 1);
  assert.equal(grown.scale, 1);
  assert.deepEqual(look("working", 12345), { alpha: 1, scale: 1, tail: 1, rate: 1 });
  assert.deepEqual(look("long", 0), { alpha: 1, scale: 1, tail: 1, rate: 1 });
  const slow = look("long", SLOW_MS * 2);
  assert.ok(slow.rate < 0.6 && slow.tail > 1.4, "a long wait is calmer with longer threads");
  const gone = look("leaving", LEAVE_MS);
  assert.equal(gone.alpha, 0);
  assert.ok(gone.scale < 0.4);
});

test("stages: each stage joins the next without a jump", () => {
  assert.deepEqual(look("appear", APPEAR_MS), look("working", 0));
  assert.deepEqual(look("working", 0), look("long", 0));
  const longEnd = look("long", SLOW_MS * 10);
  const out = look("leaving", 0, "long");
  assert.equal(out.tail, longEnd.tail);
  assert.equal(out.rate, longEnd.rate);
  assert.equal(look("leaving", 0, "working").tail, 1);
});

test("stages: odd input stays safe", () => {
  assert.equal(toStage("nope"), "working");
  assert.equal(toStage("long"), "long");
  for (const ms of [NaN, -5, Infinity]) for (const s of STAGES) {
    const v = look(s, ms);
    assert.ok(v.alpha >= 0 && v.alpha <= 1 && v.scale > 0 && v.rate > 0 && Number.isFinite(v.tail));
  }
});
