import assert from "node:assert/strict";
import { test } from "node:test";
import { STATES } from "./edge.ts";
import { BAR_COUNT, BAR_MAX, DEFAULT_TUNING, EFFECTS, barHeight, ease, layersFor, pushLevel, spreadHeight, endingLevel, pillFrame, react, roomAmount, roomBackground, wordGlow, wordsLit } from "./effects.ts";

const times = Array.from({ length: 200 }, (_, i) => i * 53);

test("each effect turns on its own layer and every other layer is completely off", () => {
  assert.deepEqual(layersFor("edge"), { edge: true, pill: false, field: "none", room: "none" });
  assert.deepEqual(layersFor("pill"), { edge: false, pill: true, field: "none", room: "none" });
  assert.deepEqual(layersFor("bars"), { edge: false, pill: false, field: "bars", room: "none" });
  assert.deepEqual(layersFor("words"), { edge: false, pill: false, field: "words", room: "none" });
  assert.deepEqual(layersFor("room", "light"), { edge: false, pill: false, field: "none", room: "light" });
  for (const e of EFFECTS) {
    const l = layersFor(e);
    const on = [l.edge, l.pill, l.field !== "none", l.room !== "none"].filter(Boolean).length;
    assert.equal(on, 1, e);
  }
});

test("the room style only applies to the room effect", () => {
  assert.equal(layersFor("edge", "edge").room, "none");
  assert.equal(layersFor("room").room, "horizon");
  assert.equal(layersFor("room", "edge").room, "edge");
});

test("reactivity scales the level and stays between 0 and 1", () => {
  assert.equal(react(0.5, 100), 0.5);
  assert.equal(react(0.5, 0), 0);
  assert.equal(react(0.8, 200), 1);
  assert.equal(react(-1, 100), 0);
});

test("typing softens the voice a little, and the turn ending fades the level from half to nothing", () => {
  assert.ok(react(0.5, 100, true) < react(0.5, 100));
  assert.equal(endingLevel(0, 1000), 0.5);
  assert.equal(endingLevel(500, 1000), 0.25);
  assert.equal(endingLevel(2000, 1000), 0);
});

test("the pill is a breathing mic when idle, and swells with the voice while listening", () => {
  const idle = [0, 900, 1800, 2700].map((t) => pillFrame("idle", 0, t, 100, 100));
  assert.ok(idle.every((f) => f.icon === "mic" && f.tone === "ink"));
  assert.ok(Math.max(...idle.map((f) => f.scale)) > 1.05 && Math.min(...idle.map((f) => f.scale)) === 1);
  assert.ok(pillFrame("listening", 1, 0, 100, 100).scale > pillFrame("listening", 0, 0, 100, 100).scale);
  assert.equal(pillFrame("listening", 1, 0, 0, 100).scale, 1);
  assert.equal(pillFrame("idle", 0, 1800, 100, 0).scale, 1);
});

test("the pill icon and colour follow the state", () => {
  assert.deepEqual(pillFrame("listening", 0, 0, 100, 100).icon, "bars");
  assert.equal(pillFrame("ending", 1, 0, 100, 100).scale, 0.94);
  assert.equal(pillFrame("thinking", 0, 0, 100, 100).icon, "dots");
  assert.equal(pillFrame("thinking", 0, 0, 100, 100).tone, "soft");
  assert.equal(pillFrame("speaking", 0, 0, 100, 100).icon, "speaker");
  assert.equal(pillFrame("speaking", 0, 0, 100, 100).tone, "second");
});

test("bars stay in range, swell in the middle, and follow height", () => {
  for (const state of STATES)
    for (const t of times)
      for (let i = 0; i < BAR_COUNT; i += 5) {
        const h = barHeight(i, state, 1, t, 200);
        assert.ok(h >= 2 - 1e-9 && h <= BAR_MAX, `${state} ${i} ${t}: ${h}`);
      }
  const mid = (BAR_COUNT - 1) / 2;
  const sum = (i: number, h: number) => times.reduce((n, t) => n + barHeight(i, "listening", 1, t, h), 0);
  assert.ok(sum(Math.round(mid), 100) > sum(0, 100));
  assert.ok(sum(Math.round(mid), 200) > sum(Math.round(mid), 50));
  assert.equal(barHeight(10, "idle", 1, 0, 100), 3);
});

test("words land one at a time while heard, faster with more pace, and all stay lit otherwise", () => {
  assert.equal(wordsLit(6, "idle", 5000, 100), 6);
  assert.equal(wordsLit(6, "listening", 0, 100), 1);
  assert.equal(wordsLit(6, "listening", 330, 100), 2);
  assert.equal(wordsLit(6, "listening", 99999, 100), 6);
  assert.ok(wordsLit(6, "listening", 1000, 200) > wordsLit(6, "listening", 1000, 100));
  assert.equal(wordsLit(6, "thinking", 0, 100), 6);
  assert.equal(wordsLit(6, "ending", 0, 100), 6);
});

test("word glow grows with the voice and with the slider, and 0 turns it off", () => {
  assert.ok(wordGlow(1, 100) > wordGlow(0, 100));
  assert.ok(wordGlow(0.5, 200) > wordGlow(0.5, 100));
  assert.equal(wordGlow(1, 0), 0);
});

test("the room is lit by the voice, breathes while thinking, and is nearly dark when idle", () => {
  for (const t of times) assert.ok(roomAmount("thinking", 0, t, 100) > 0.09 && roomAmount("thinking", 0, t, 100) < 0.31);
  assert.equal(roomAmount("idle", 1, 0, 100), 0.04);
  assert.equal(roomAmount("listening", 0.6, 0, 100), 0.6);
  assert.equal(roomAmount("listening", 0.6, 0, 0), 0);
  assert.equal(roomAmount("speaking", 1, 0, 200), 1);
});

test("room backgrounds: none paints nothing, the others are transparent where dark and reach follows the slider", () => {
  assert.equal(roomBackground("none", "#f00", 1, 100), "none");
  for (const kind of ["horizon", "light", "edge"] as const) {
    const css = roomBackground(kind, "#f00", 0.5, 100);
    assert.match(css, /transparent/);
    assert.notEqual(css, roomBackground(kind, "#f00", 0.5, 50));
    assert.notEqual(css, roomBackground(kind, "#f00", 0.9, 100));
  }
});

test("the defaults are 100%, with a 2px edge and fine 2px bars", () => {
  assert.equal(DEFAULT_TUNING.edgeWeight, 2);
  assert.deepEqual([DEFAULT_TUNING.barsWidth, DEFAULT_TUNING.barsGap, DEFAULT_TUNING.barsCount], [2, 5, 32]);
  const px = ["edgeWeight", "barsWidth", "barsGap", "barsCount"];
  for (const [k, v] of Object.entries(DEFAULT_TUNING)) if (!px.includes(k)) assert.equal(v, 100, k);
});

test("the voice enters at the middle and moves outward one step at a time", () => {
  let h: number[] = [0, 0, 0, 0];
  h = pushLevel(h, 1);
  h = pushLevel(h, 0);
  assert.deepEqual(h, [0, 1, 0, 0]);
  h = pushLevel(h, 0);
  assert.deepEqual(h, [0, 0, 1, 0]);
  assert.equal(pushLevel([0.2], 5)[0], 1, "levels are clamped");
});

test("spread bars are mirrored around the middle and tallest where the voice is", () => {
  const h = [1, 0.5, 0, 0, 0];
  for (let i = 0; i < 5; i++) assert.equal(spreadHeight(i, 10, h, 100), spreadHeight(9 - i, 10, h, 100));
  assert.ok(spreadHeight(4, 10, h, 100) > spreadHeight(2, 10, h, 100));
  assert.equal(spreadHeight(0, 10, [0, 0, 0, 0, 0], 100), 3);
});

test("easing moves toward the target without overshooting, and more smoothness is slower", () => {
  const quick = ease(0, 10, 16, 0);
  const slow = ease(0, 10, 16, 200);
  assert.ok(quick > slow && slow > 0 && quick < 10);
  assert.equal(ease(4, 4, 16, 100), 4);
});
