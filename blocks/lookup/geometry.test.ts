import assert from "node:assert/strict";
import { test } from "node:test";
import { stack, place, keyboardInset } from "./geometry.ts";

test("stacks markers that share a line", () => {
  assert.deepEqual(stack([{ y: 10 }, { y: 10 }, { y: 90 }]).map((s) => s.y), [10, 32, 90]);
});

const block = { width: 800, height: 520 };
const at = (left: number, top: number) => ({ left, top, width: 120, height: 20 });

test("sits below an excerpt near the top, with the arrow on its centre", () => {
  const p = place(at(300, 100), block);
  assert.equal(p.side, "below");
  assert.equal(p.left + p.arrow, 360);
});
test("flips above near the bottom", () => {
  assert.equal(place(at(300, 440), block).side, "above");
});
test("stays inside both edges", () => {
  assert.equal(place(at(0, 100), block).left, 8);
  const p = place(at(680, 100), block);
  assert.equal(p.left + p.width, 792);
});
test("narrows on a small block", () => {
  assert.equal(place(at(20, 100), { width: 340, height: 520 }).width, 324);
});
test("stays visible when the excerpt scrolls away", () => {
  const p = place(at(300, -400), block);
  assert.ok(p.offset >= 8 && p.offset + p.maxHeight <= block.height);
});

test("no lift while the block is fully visible", () => {
  assert.equal(keyboardInset({ bottom: 700, height: 520 }, 760), 0);
});
test("lifts by the covered part, leaving room for the sheet", () => {
  assert.equal(keyboardInset({ bottom: 700, height: 520 }, 500), 200);
  assert.equal(keyboardInset({ bottom: 700, height: 520 }, 100), 280);
});
