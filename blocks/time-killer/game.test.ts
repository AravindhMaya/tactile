import assert from "node:assert/strict";
import { test } from "node:test";
import { CEILING, PLAYER, RUNWAY, createGame, isTypingKey, press, release, shouldExpand, step, type Game, type Thing } from "./game.ts";

const run = (g: Game, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) g = step(g, 1 / 60);
  return g;
};
const calm = (kind: Game["kind"]) => ({ ...createGame(kind, 600, () => 0.5), wait: 999 });
const at = (type: Thing["type"], y: number): Thing => ({ type, x: PLAYER.x, y, w: 18, h: 18 });

test("runner jumps and lands", () => {
  let g = press(calm("runner"));
  g = run(g, 0.3);
  assert.ok(g.y > 60);
  g = run(g, 0.6);
  assert.equal(g.y, 0);
});
test("floor obstacle ends the round, floating one passes overhead", () => {
  const base = { ...press(calm("runner")), vy: 0 };
  assert.equal(step({ ...base, things: [at("ghost", 0)] }, 0.001).phase, "over");
  assert.equal(step({ ...base, things: [at("ghost", 30)] }, 0.001).phase, "play");
});
test("press after a crash starts a new round", () => {
  const g = press({ ...calm("runner"), phase: "over", score: 50 });
  assert.equal(g.phase, "play");
  assert.equal(g.score, 0);
});
test("glide: floor and ceiling are safe", () => {
  let g = run(press(calm("glide")), 2);
  assert.equal(g.y, CEILING);
  g = run(release(g), 2);
  assert.equal(g.y, 0);
  assert.equal(g.phase, "play");
});
test("glide: coins score, zappers end the round", () => {
  const base = release(press(calm("glide")));
  const got = step({ ...base, things: [at("coin", 0)] }, 0.001);
  assert.equal(got.coins, 1);
  assert.ok(got.score >= 10);
  assert.equal(step({ ...base, things: [at("bar", 0)] }, 0.001).phase, "over");
});
test("box expands only after the delay, empty, while thinking", () => {
  assert.equal(shouldExpand(true, "", 2999, 3000), false);
  assert.equal(shouldExpand(true, "", 3000, 3000), true);
  assert.equal(shouldExpand(true, "a", 5000, 3000), false);
  assert.equal(shouldExpand(false, "", 5000, 3000), false);
});
test("typing keys", () => {
  assert.equal(isTypingKey({ key: "a" }), true);
  assert.equal(isTypingKey({ key: " " }), false);
  assert.equal(isTypingKey({ key: "Shift" }), false);
  assert.equal(isTypingKey({ key: "v", metaKey: true }), false);
});
test("opening is calm: clear runway, no floating obstacles early", () => {
  let g = press(createGame("runner", 600, () => 0.99));
  g = run(g, RUNWAY - 0.1);
  assert.equal(g.things.length, 0);
  g = run(g, 0.2);
  assert.equal(g.things.length, 1);
  assert.equal(g.things[0]!.y, 0);
});
test("glide opens with coins", () => {
  const g = run(press(createGame("glide", 600, () => 0.5)), 0.7);
  assert.ok(g.things.length >= 5 && g.things.every((o) => o.type === "coin"));
});
