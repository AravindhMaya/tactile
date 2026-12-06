import assert from "node:assert/strict";
import { test } from "node:test";
import { ENDING_MS, STATES, announce, edgeFrame, follow, gradient, standInVoice, type EdgeInput } from "./edge.ts";

const base: EdgeInput = { state: "listening", level: 0.5, typing: false, turnCue: true, inState: 0, now: 0 };
const times = Array.from({ length: 500 }, (_, i) => i * 37);

test("the stand-in voice stays between 0 and 1, and is silent unless listening or speaking", () => {
  for (const state of STATES)
    for (const t of times) {
      const v = standInVoice(state, t);
      assert.ok(v >= 0 && v <= 1, `${state} ${t}: ${v}`);
      if (state !== "listening" && state !== "speaking") assert.equal(v, 0);
    }
});

test("follow stays in range and moves toward the voice", () => {
  assert.ok(follow(0, 1) > 0 && follow(0, 1) <= 1);
  assert.ok(follow(1, 0) < 1 && follow(1, 0) >= 0);
  assert.equal(follow(5, 5), 1);
});

test("a louder voice never spreads the light less", () => {
  for (const state of ["listening", "speaking"] as const)
    assert.ok(edgeFrame({ ...base, state, level: 0.9 }).spread >= edgeFrame({ ...base, state, level: 0.2 }).spread);
});

test("idle is a still, faint edge", () => {
  const f = edgeFrame({ ...base, state: "idle" });
  assert.equal(f.spread, 0);
  assert.equal(f.sweep, null);
});

test("ending pulls the light in from wide to narrow, once", () => {
  const at = (ms: number) => edgeFrame({ ...base, state: "ending", inState: ms }).spread;
  assert.equal(at(0), 34);
  assert.ok(at(ENDING_MS / 2) < 34 && at(ENDING_MS / 2) > 3);
  assert.equal(at(ENDING_MS), 3);
  assert.equal(at(ENDING_MS * 5), 3);
  for (let ms = 0; ms < ENDING_MS; ms += 50) assert.ok(at(ms + 50) <= at(ms));
});

test("without the turn cue, ending looks like thinking", () => {
  const f = edgeFrame({ ...base, state: "ending", turnCue: false, now: 1000 });
  assert.notEqual(f.sweep, null);
});

test("only speaking uses the second colour", () => {
  for (const state of STATES) assert.equal(edgeFrame({ ...base, state }).hot, state === "speaking" ? 1 : 0);
});

test("typing keeps the spread but softens the glow", () => {
  const plain = edgeFrame({ ...base, level: 0.8 });
  const typing = edgeFrame({ ...base, level: 0.8, typing: true });
  assert.equal(typing.spread, plain.spread);
  assert.ok(typing.glow.opacity < plain.glow.opacity);
});

test("thinking sweeps along the edge and wraps", () => {
  const a = edgeFrame({ ...base, state: "thinking", now: 0 }).sweep!;
  const b = edgeFrame({ ...base, state: "thinking", now: 2250 }).sweep!;
  assert.equal(a, 0);
  assert.ok(b > a && b < 700);
  assert.equal(edgeFrame({ ...base, state: "thinking", now: 4500 }).sweep, 0);
});

test("every frame has finite numbers in range", () => {
  for (const state of STATES)
    for (const typing of [false, true])
      for (const t of times) {
        const f = edgeFrame({ state, level: standInVoice(state, t), typing, turnCue: true, inState: t % 1500, now: t });
        assert.ok(f.spread >= 0 && f.spread <= 48);
        assert.ok(f.glow.opacity >= 0 && f.glow.opacity <= 1);
        assert.ok(f.glow.blur > 0 && f.glow.pad > 0);
      }
});

test("the gradient has a bright centre only while light is spreading", () => {
  const spread = gradient(edgeFrame({ ...base }), "#111", "#222", "#333");
  assert.match(spread, /#111 100\.0%, transparent\) 50\.0%/);
  const still = gradient(edgeFrame({ ...base, state: "idle" }), "#111", "#222", "#333");
  assert.doesNotMatch(still, /gradient/);
  assert.match(gradient(edgeFrame({ ...base, state: "speaking" }), "#111", "#222", "#333"), /#222 100\.0%, transparent\) 50\.0%/);
});

test("the glow can be fully quiet away from the light", () => {
  const g = gradient(edgeFrame({ ...base }), "#111", "#222", "#333", 0);
  assert.match(g, /#111 0\.0%, transparent\) /);
  assert.match(g, /#111 100\.0%, transparent\) 50\.0%/);
});

test("the light eases in: stops rise smoothly and stay in order", () => {
  const g = gradient(edgeFrame({ ...base, level: 0.7 }), "#111", "#222", "#333");
  const stops = [...g.matchAll(/#111 ([\d.]+)%, transparent\) ([\d.]+)%/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
  assert.ok(stops.length >= 9);
  const peak = stops.findIndex(([a]) => a === 100);
  for (let i = 1; i <= peak; i++) assert.ok(stops[i]![0] >= stops[i - 1]![0] && stops[i]![1] >= stops[i - 1]![1]);
  for (let i = peak + 1; i < stops.length; i++) assert.ok(stops[i]![0] <= stops[i - 1]![0] && stops[i]![1] >= stops[i - 1]![1]);
  // No sudden jumps: the biggest step in strength stays under half the range.
  for (let i = 1; i < stops.length; i++) assert.ok(Math.abs(stops[i]![0] - stops[i - 1]![0]) < 40);
});

test("announcements name the state, and typing while listening", () => {
  assert.equal(announce("listening", false), "Listening");
  assert.equal(announce("listening", true), "Listening while you type");
  assert.equal(announce("thinking", true), "Thinking");
});

test("tuning at 1 changes nothing, and each slider scales only what it names", () => {
  const f = (tune?: { spread: number; strength: number; reach: number }) => edgeFrame({ ...base, level: 0.7, tune });
  const plain = f();
  assert.deepEqual(f({ spread: 1, strength: 1, reach: 1 }), plain);
  assert.ok(f({ spread: 2, strength: 1, reach: 1 }).spread > plain.spread);
  assert.equal(f({ spread: 2, strength: 1, reach: 1 }).glow.opacity, plain.glow.opacity);
  assert.ok(f({ spread: 1, strength: 0.5, reach: 1 }).glow.opacity < plain.glow.opacity);
  assert.ok(f({ spread: 1, strength: 1, reach: 2 }).glow.blur > plain.glow.blur);
  assert.equal(f({ spread: 1, strength: 1, reach: 2 }).spread, plain.spread);
});

test("tuned frames stay in range", () => {
  for (const state of STATES)
    for (const t of times) {
      const frame = edgeFrame({ ...base, state, level: standInVoice(state, t), inState: t % 1200, now: t, tune: { spread: 1.5, strength: 1.5, reach: 2 } });
      assert.ok(frame.glow.opacity >= 0 && frame.glow.opacity <= 1 && frame.ring >= 0 && frame.ring <= 1, `${state} ${t}`);
    }
});
