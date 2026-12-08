import assert from "node:assert/strict";
import { test } from "node:test";
import { actionLabel, receipt, safeScope, scopesFor, startingTicks } from "./logic.ts";
import type { ApprovalRequest } from "./types.ts";

const low: ApprovalRequest = { icon: "code", title: "Run tests", meta: "npm test", verb: "Run", risk: "low", covers: "npm test" };
const high: ApprovalRequest = { ...low, risk: "high", verb: "Pay" };
const list: ApprovalRequest = {
  ...low,
  verb: "Approve",
  content: { kind: "list", items: [{ id: "a", label: "A" }, { id: "b", label: "B", flag: "Check" }] },
};

test("risky actions can only be allowed once", () => {
  assert.deepEqual(scopesFor(high), ["once"]);
  assert.deepEqual(scopesFor({ ...low, onceOnly: true }), ["once"]);
  assert.equal(safeScope(high, "always"), "once");
});

test("always needs to say what it covers", () => {
  assert.deepEqual(scopesFor({ ...low, covers: undefined }), ["once", "task"]);
  assert.deepEqual(scopesFor(low), ["once", "task", "always"]);
});

test("flagged items start unticked", () => {
  assert.deepEqual(startingTicks(list), ["a"]);
  assert.equal(actionLabel(list, "once", "menu", 1), "Approve 1");
});

test("button and receipt wording", () => {
  assert.equal(actionLabel(high, "once", "menu", 0), "Hold to pay");
  assert.equal(actionLabel(low, "task", "menu", 0), "Allow for task");
  assert.equal(actionLabel(low, "task", "switch", 0), "Allow");
  assert.equal(actionLabel(low, "task", "button", 0), "Allow once");
  assert.equal(receipt(low, "always"), "Always allowing npm test");
});
