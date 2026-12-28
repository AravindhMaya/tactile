import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, aside, cleanSteps, cut, evidence, nextAfter, routineAside, routineTitle, spoken, stepAt, undoLabel } from "./logic.ts";
import type { Change } from "./types.ts";

const make = (id: string, more: Partial<Change> = {}): Change => ({ id, title: id, status: "review", undoable: true, ...more });

test("arrange: what can't be undone comes first, then what was assumed", () => {
  const order = arrange([make("safe"), make("guess", { checked: false }), make("gone", { undoable: undefined }), make("worst", { undoable: false, checked: false })]);
  assert.deepEqual(order.map((c) => c.id), ["worst", "gone", "guess", "safe"]);
});

test("arrange: deciding does not move a row", () => {
  const order = arrange([make("a", { status: "kept" }), make("b"), make("c", { status: "undone" })]);
  assert.deepEqual(order.map((c) => c.id), ["a", "b", "c"]);
});

test("arrange: survives bad data", () => {
  const order = arrange([null as never, make("a"), make("a"), make("b", { status: "nope" as never, title: "", before: "x" as never, linked: { count: NaN, what: "tests" } })]);
  assert.equal(order.length, 2);
  assert.equal(order[1]!.status, "review");
  assert.equal(order[1]!.title, "Untitled change");
  assert.deepEqual(order[1]!.before, []);
  assert.equal(order[1]!.linked, undefined);
  assert.deepEqual(arrange(undefined as never), []);
});

test("undo is only promised when the app says so", () => {
  assert.equal(aside(make("a", { undoable: undefined, where: "auth.ts" })), "Can’t undo");
  assert.equal(aside(make("a", { where: "auth.ts" })), "auth.ts");
});

test("next: goes on, then round to the top, and stops when none are left", () => {
  const list = [make("a"), make("b", { status: "kept" }), make("c")];
  assert.equal(nextAfter(list, "a"), "c");
  assert.equal(nextAfter(list, "c"), "a");
  assert.equal(nextAfter(list), "a");
  assert.equal(nextAfter([make("a")], "a"), null);
});

test("spoken: counts, and says what was undone", () => {
  const routine = { count: 11 };
  assert.equal(spoken([make("a"), make("b", { status: "undone" })], routine), "13 changes, 1 to review, 1 undone");
  assert.equal(spoken([make("a", { status: "kept" })]), "1 change, all reviewed");
  assert.equal(spoken([], routine), "11 changes, nothing to review");
  assert.equal(spoken([]), "No changes");
});

test("evidence: tells checked from assumed", () => {
  assert.equal(evidence(make("a", { checked: true, note: "nothing imports it" })), "Checked: nothing imports it");
  assert.equal(evidence(make("a", { checked: false, note: "looked unused" })), "Not checked: looked unused");
  assert.equal(evidence(make("a", { note: "As asked." })), "As asked.");
  assert.equal(evidence(make("a", { status: "undone", linked: { count: 2, what: "tests" } })), "Back to how it was, with 2 tests.");
});

test("linked: the button and the routine row name what goes too", () => {
  const c = make("a", { linked: { count: 2, what: "tests" } });
  const routine = { count: 11 };
  assert.equal(undoLabel(c), "Undo with 2 tests");
  assert.equal(routineAside(routine, [c]), "");
  assert.equal(routineAside(routine, [c], "a"), "2 would go too");
  assert.equal(routineAside(routine, [{ ...c, status: "undone" }]), "2 undone");
  assert.equal(routineAside({ count: 1 }, [c], "a"), "1 would go too");
});

test("cut: long diffs are shortened", () => {
  assert.deepEqual(cut(["a"]), { shown: ["a"], more: 0 });
  assert.equal(cut(Array(20).fill("x")).more, 14);
});

test("steps: the review waits for the one still under way", () => {
  const steps = cleanSteps([{ label: "a" }, { label: "b", status: "running" }, { label: "c", status: "waiting" }]);
  assert.equal(stepAt(steps), 1);
  assert.equal(stepAt(cleanSteps([{ label: "a" }, { label: "b", status: "nope" as never }, null as never])), -1);
  assert.deepEqual(cleanSteps(undefined), []);
});

test("routine: counts read well", () => {
  assert.equal(routineTitle({ count: 1 }), "1 routine change");
  assert.equal(routineTitle({ count: 11 }), "11 routine changes");
});
