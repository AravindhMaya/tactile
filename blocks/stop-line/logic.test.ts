import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, cleanItems, cleanSteps, GAP, goLabel, nearest, PAD, phaseOf, placeOf, places, ROW, shift, spoken, stopAt, suggested } from "./logic.ts";
import type { PlanStep, StepStatus } from "./types.ts";

const plan = (...status: StepStatus[]): PlanStep[] =>
  [
    { id: "find", label: "Find", check: "You check the invoices" },
    { id: "who", label: "Who" },
    { id: "write", label: "Write", check: "You check the drafts" },
    { id: "send", label: "Send", undoable: false, verb: "Send" },
    { id: "log", label: "Log" },
  ].map((s, i) => ({ ...s, status: status[i] ?? "waiting" }));

test("the line starts above the first step that can't be undone", () => {
  assert.equal(suggested(plan()), 3);
  assert.equal(suggested(plan().map((s) => ({ ...s, undoable: true }))), 3);
  assert.equal(suggested([{ id: "a", label: "A", undoable: false, check: "x" }, { id: "b", label: "B" }]), 2, "nothing to check before it");
});

test("it only stops where there is something to check, or at the end", () => {
  assert.deepEqual(places(plan()), [1, 3, 5]);
  assert.deepEqual(places([]), [0]);
});

test("it can't move above work that has begun", () => {
  assert.deepEqual(places(plan("done", "running")), [3, 5]);
  assert.deepEqual(places(plan("done")), [1, 3, 5]);
  assert.deepEqual(places(plan("done", "done", "done", "running")), [5]);
});

test("an unknown stop falls back to the safe place, never to the end", () => {
  assert.equal(placeOf(plan(), "nope"), 3);
  assert.equal(placeOf(plan(), "who"), 3);
  assert.equal(placeOf(plan(), undefined), 3);
  assert.equal(placeOf(plan(), null), 5);
  assert.equal(placeOf(plan(), "find"), 1);
});

test("a stop the agent has passed moves on to the next check", () => {
  assert.equal(placeOf(plan("done", "running"), "find"), 3);
});

test("a place and a stop are the same thing both ways", () => {
  for (const n of places(plan())) assert.equal(placeOf(plan(), stopAt(plan(), n)), n);
});

test("dragging lands on the nearest place, and keys move one at a time", () => {
  assert.equal(nearest([1, 3, 5], 1.8), 1);
  assert.equal(nearest([1, 3, 5], 4.2), 5);
  assert.equal(shift([1, 3, 5], 3, 1), 5);
  assert.equal(shift([1, 3, 5], 5, 1), 5);
  assert.equal(shift([1, 3, 5], 1, -9), 1);
});

test("it waits only once the work above the line is done", () => {
  assert.equal(phaseOf(plan("done", "done", "running"), 3), "working");
  assert.equal(phaseOf(plan("done", "done", "done"), 3), "waiting");
  assert.equal(phaseOf(plan("done", "done", "done"), 5), "working");
  assert.equal(phaseOf(plan("done", "done", "done", "done", "done"), 5), "done");
});

test("rows below the line make room", () => {
  const { rows, line, height } = arrange(5, 3, GAP);
  assert.equal(line, PAD + 3 * ROW);
  assert.equal(rows[3]! - rows[2]!, ROW + GAP);
  assert.equal(height, PAD * 2 + 5 * ROW + GAP);
});

test("the button says what will happen and to how many", () => {
  const items = [{ id: "a", label: "A" }, { id: "b", label: "B", out: true }];
  assert.equal(goLabel(plan()[3], items), "Send 1");
  assert.equal(goLabel(plan()[1], items), "Continue with 1");
  assert.equal(goLabel(plan()[3], [{ id: "a", label: "A", out: true }]), "Nothing left");
  assert.equal(goLabel(undefined, []), "Continue");
});

test("bad data is dropped, not drawn", () => {
  assert.equal(cleanSteps([null, 4, { id: "a" }, { id: "a", label: "Again" }]).length, 1);
  assert.equal(cleanSteps("no").length, 0);
  assert.equal(cleanItems([{ id: "a", label: 5, why: {} }])[0]?.label, "Untitled");
});

test("a screen reader hears why it stopped", () => {
  assert.equal(spoken(plan("done", "done", "done"), "waiting", 3, [{ id: "a", label: "A", why: "Odd" }, { id: "b", label: "B" }]), "Stopped. You check the drafts. 1 of 2 look unusual.");
});
