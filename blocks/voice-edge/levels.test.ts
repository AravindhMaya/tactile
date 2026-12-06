import assert from "node:assert/strict";
import { test } from "node:test";
import { accentOf, barHeights, clamp01, iconOf, pillScale, roomLevel, speechLevel, wordTones, wordsOf } from "./levels.ts";

test("clamps levels, and treats NaN as silence", () => {
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(Number.NaN), 0);
});

test("the pill swells with the voice and pulls in when the turn ends", () => {
  assert.ok(pillScale("listening", 1) > pillScale("listening", 0));
  assert.ok(pillScale("typing", 1) < pillScale("listening", 1));
  assert.equal(pillScale("ending", 1), 0.94);
  assert.equal(pillScale("idle", 1), 1);
});

test("the room keeps following the voice while typing, a little softer", () => {
  assert.ok(roomLevel("typing", 1) > roomLevel("typing", 0));
  assert.ok(roomLevel("typing", 1) < roomLevel("listening", 1));
  assert.ok(roomLevel("ending", 1, true) < roomLevel("ending", 1, false));
});

test("idle bars are flat dots; speaking bars are centre-weighted", () => {
  assert.ok(barHeights("idle", 1, 3).every((h) => h === 0.06));
  const bars = barHeights("listening", 1, 5, 36);
  const edge = (bars[0] ?? 0) + (bars[35] ?? 0);
  const middle = (bars[17] ?? 0) + (bars[18] ?? 0);
  assert.ok(middle > edge);
  assert.ok(bars.every((h) => h >= 0 && h <= 1));
});

test("thinking is a quiet wave, ending collapses the bars", () => {
  assert.ok(Math.max(...barHeights("thinking", 1, 9)) < 0.4);
  assert.ok(Math.max(...barHeights("ending", 1, 9)) < 0.2);
});

test("state picks the accent and icon", () => {
  assert.equal(accentOf("listening"), "ac");
  assert.equal(accentOf("speaking"), "ac2");
  assert.equal(accentOf("idle"), "muted");
  assert.equal(iconOf("idle"), "mic");
  assert.equal(iconOf("typing"), "bars");
  assert.equal(iconOf("thinking"), "dots");
});

test("words light up in order, with one marked next", () => {
  assert.deepEqual(wordTones(4, 0.5), ["lit", "lit", "next", "dim"]);
  assert.deepEqual(wordTones(2, 1), ["lit", "lit"]);
  assert.deepEqual(wordsOf("  make it  Friday "), ["make", "it", "Friday"]);
});

test("the pretend voice stays in range and has quiet gaps", () => {
  let level = 0;
  let quiet = 0;
  for (let t = 0; t < 400; t++) {
    level = speechLevel(level, t, 0.5);
    assert.ok(level >= 0 && level <= 1);
    if (level < 0.1) quiet++;
  }
  assert.ok(quiet > 10);
});

import { ringGlow, ringSpread } from "./levels.ts";

test("the edge ring spreads with the voice, and softer while typing", () => {
  assert.equal(ringSpread("listening", 0), 6);
  assert.equal(ringSpread("listening", 1), 48);
  assert.ok(ringSpread("typing", 1) < ringSpread("listening", 1));
  assert.ok(ringGlow("typing", 1) < ringGlow("speaking", 1));
});
