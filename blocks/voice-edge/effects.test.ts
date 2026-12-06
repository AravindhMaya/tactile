import assert from "node:assert/strict";
import { test } from "node:test";
import { STATES } from "./edge.ts";
import { BAR_COUNT, BAR_MAX, DEFAULT_TUNING, EFFECTS, barHeight, layersFor, pillFrame, react, roomAmount, roomBackground, wordGlow, wordsLit } from "./effects.ts";

const times = Array.from({ length: 200 }, (_, i) => i * 53);

test("calm is the pill and the edge light; every other preset turns the edge light off", () => {
  assert.deepEqual(layersFor("calm"), { pill: true, edge: true, field: "none", room: "none" });
  for (const e of EFFECTS) if (e !== "calm" && e !== "custom") assert.equal(layersFor(e).edge, false, e);
});

test("a preset fills the box with at most one thing, and lights at most one room", () => {
  assert.equal(layersFor("bars").field, "bars");
  assert.equal(layersFor("words").field, "words");
  assert.equal(layersFor("bars").room, "none");
  assert.equal(layersFor("horizon").room, "horizon");
  assert.equal(layersFor("room-light").room, "light");
  assert.equal(layersFor("room-edge").room, "edge");
  assert.equal(layersFor("horizon").field, "none");
});

test("custom mixes the layers, and starts from calm", () => {
  assert.deepEqual(layersFor("custom"), { pill: true, edge: true, field: "none", room: "none" });
  assert.deepEqual(layersFor("custom", { pill: false, edgeLight: false, field: "words", room: "light" }), { pill: false, edge: false, field: "words", room: "light" });
});

test("reactivity scales the level and stays between 0 and 1", () => {
  assert.equal(react(0.5, 100), 0.5);
  assert.equal(react(0.5, 0), 0);
  assert.equal(react(0.8, 200), 1);
  assert.equal(react(-1, 100), 0);
});

test("the pill swells with the voice, and swell 0 keeps it still", () => {
  assert.ok(pillFrame("listening", 1, 0, 100, 100).scale > pillFrame("listening", 0, 0, 100, 100).scale);
  assert.equal(pillFrame("listening", 1, 0, 0, 100).scale, 1);
  assert.equal(pillFrame("thinking", 1, 0, 100, 0).scale, 1);
  assert.equal(pillFrame("ending", 1, 0, 100, 100).scale, 0.94);
  assert.equal(pillFrame("thinking", 0, 0, 100, 100).filled, false);
});

test("bars stay in range, swell in the middle, and follow height", () => {
  for (const state of STATES)
    for (const t of times)
      for (let i = 0; i < BAR_COUNT; i += 5) {
        const h = barHeight(i, state, 1, t, 200);
        assert.ok(h >= 3 - 1e-9 && h <= BAR_MAX, `${state} ${i} ${t}: ${h}`);
      }
  const mid = (BAR_COUNT - 1) / 2;
  const sum = (i: number, h: number) => times.reduce((n, t) => n + barHeight(i, "listening", 1, t, h), 0);
  assert.ok(sum(Math.round(mid), 100) > sum(0, 100));
  assert.ok(sum(Math.round(mid), 200) > sum(Math.round(mid), 50));
  assert.equal(barHeight(10, "idle", 1, 0, 100), 3);
});

test("words land one at a time, faster with more pace, and all stay lit after listening", () => {
  assert.equal(wordsLit(6, "idle", 5000, 100), 0);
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

test("the defaults are 100%, with a 2px edge and 3px bars", () => {
  assert.equal(DEFAULT_TUNING.edgeWeight, 2);
  assert.equal(DEFAULT_TUNING.barsWidth, 3);
  for (const [k, v] of Object.entries(DEFAULT_TUNING)) if (k !== "edgeWeight" && k !== "barsWidth") assert.equal(v, 100, k);
});
