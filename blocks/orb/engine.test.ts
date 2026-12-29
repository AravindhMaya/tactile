import assert from "node:assert/strict";
import { test } from "node:test";
import { MOODS, STATES, STILL, follow, noise3, radial, simulatedLevel, targetEnergy, wave } from "./engine.ts";

const times = Array.from({ length: 400 }, (_, i) => i * 0.037);

test("the stand-in voice stays between 0 and 1, and is silent when idle or thinking", () => {
  for (const state of STATES)
    for (const t of times) {
      const v = simulatedLevel(state, t);
      assert.ok(v >= 0 && v <= 1, `${state} ${t}: ${v}`);
      if (state === "idle" || state === "thinking") assert.equal(v, 0);
    }
});

test("energy is always 0 to 1, even with a loud level and high reactivity", () => {
  for (const state of STATES)
    for (const t of times) {
      const e = targetEnergy(state, 1.7, t, 1.5);
      assert.ok(e >= 0 && e <= 1);
    }
});

test("only listening and speaking follow the level", () => {
  for (const state of STATES) {
    const quiet = targetEnergy(state, 0, 0);
    const loud = targetEnergy(state, 1, 0);
    if (MOODS[state].live > 0) assert.ok(loud > quiet);
    else assert.equal(loud, quiet);
  }
});

test("a louder level never gives a calmer orb", () => {
  for (const state of STATES) assert.ok(targetEnergy(state, 0.8, 1) >= targetEnergy(state, 0.2, 1));
});

test("the outline never leaves its energy", () => {
  for (const energy of [0, 0.3, 1])
    for (const t of times)
      for (let a = 0; a < 6.3; a += 0.3) assert.ok(Math.abs(radial(a, t, energy)) <= energy + 1e-9);
});

test("space noise stays between -1 and 1", () => {
  for (const t of times)
    for (let i = 0; i < 30; i++) {
      const v = noise3(Math.sin(i), Math.cos(i * 1.3), Math.sin(i * 0.7), t);
      assert.ok(v >= -1 && v <= 1);
    }
});

test("the voice wave fades to nothing at both edges and stays inside 1", () => {
  for (const t of times)
    for (const depth of [-1, 0, 1]) {
      assert.ok(Math.abs(wave(-1, depth, t)) < 1e-9 && Math.abs(wave(1, depth, t)) < 1e-9);
      for (let x = -1; x <= 1; x += 0.1) assert.ok(Math.abs(wave(x, depth, t)) <= 1 + 1e-9);
    }
});

test("follow reaches its target without overshooting, at any frame rate", () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 15, 0.05]) {
    let v = 0;
    for (let i = 0; i < 2000; i++) {
      v = follow(v, 0.8, dt);
      assert.ok(v <= 0.8);
    }
    assert.ok(Math.abs(v - 0.8) < 1e-6);
  }
});

test("the still frames tell the states apart", () => {
  assert.equal(new Set(STATES.map((s) => STILL[s])).size, STATES.length);
});
