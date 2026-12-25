import assert from "node:assert/strict";
import { test } from "node:test";
import { amount, attention, clean, line, links, settled, summary } from "./logic.ts";
import { add, answer, begin, redirect, retry, step, stop, type Run } from "./sim.ts";
import { STORIES } from "./stories.ts";
import type { Helper } from "./types.ts";

const h = (id: string, status: Helper["status"]): Helper => ({ id, name: id.toUpperCase(), status });
const { helpers: scripts, extras } = STORIES.team;
const extra = extras[0]!;
const all = [...scripts, ...extras];
const get = (run: Run, id: string) => run.helpers.find((x) => x.id === id)!;
const forward = (run: Run, seconds: number) => {
  for (let i = 0; i < seconds * 5; i++) run = step(run, all, 0.2);
  return run;
};

test("clean drops holes and repeats and fixes unknown states", () => {
  assert.deepEqual(clean(null), []);
  const out = clean([null, { id: "a", name: "A", status: "nope" }, { id: "a", name: "again", status: "done" }]);
  assert.deepEqual(out, [{ id: "a", name: "A", status: "queued" }]);
});

test("amount stays between 0 and 1", () => {
  assert.equal(amount(NaN), 0);
  assert.equal(amount(4), 1);
  assert.equal(amount(-1), 0);
});

test("a failed helper keeps the group open", () => {
  assert.equal(settled([h("a", "done"), h("b", "failed")]), false);
  assert.equal(settled([h("a", "done"), h("b", "stopped")]), true);
  assert.equal(settled([]), false);
});

test("the summary puts a question before a failure", () => {
  assert.equal(summary([h("a", "failed"), h("b", "needs-you")]).text, "B needs you");
  assert.equal(summary([h("a", "failed"), h("b", "working")]).text, "A failed");
  assert.equal(summary([h("a", "working"), h("b", "done")]).text, "Waiting on 1 helper");
  assert.equal(summary([h("a", "done"), h("b", "stopped")]).text, "1 helper done, 1 stopped");
});

test("a card says who it waits for", () => {
  assert.equal(line({ ...h("a", "waiting"), waitingOn: "PM" }), "Waiting on PM");
});

test("a helper waits for the one before it", () => {
  let run = begin(scripts);
  assert.equal(get(run, "ux").status, "waiting");
  run = forward(run, 4.6);
  assert.equal(get(run, "pm").status, "done");
  assert.equal(get(run, "ux").status, "working");
});

test("ask, answer, fail, retry and finish", () => {
  let run = forward(begin(scripts), 12);
  assert.equal(get(run, "eng").status, "needs-you");
  assert.equal(get(run, "ux").status, "failed");
  run = retry(answer(run, "eng", "Stripe"), "ux");
  run = forward(run, 12);
  assert.ok(settled(run.helpers));
});

test("stopping the first helper does not strand the one waiting", () => {
  const run = step(stop(begin(scripts), "pm"), all, 0.2);
  assert.equal(get(run, "ux").status, "working");
});

test("redirect sends a finished helper back to work", () => {
  const run = redirect(forward(begin(scripts), 5), "pm", "mobile only");
  assert.equal(get(run, "pm").status, "working");
  assert.equal(get(run, "pm").detail, "Now: mobile only");
});

test("a helper is added once", () => {
  const run = add(add(begin(scripts), extra), extra);
  assert.equal(run.helpers.length, 4);
});

test("a question is opened before a failure", () => {
  assert.equal(attention([h("a", "failed"), h("b", "needs-you")])?.id, "b");
  assert.equal(attention([h("a", "working")]), undefined);
});

test("links follow who is waiting on whom, and stay after the handover", () => {
  const list = [h("a", "done"), { ...h("b", "waiting"), waitingOn: "A" }, { ...h("c", "working"), waitingOn: "A" }, { ...h("d", "waiting"), waitingOn: "nobody" }];
  assert.deepEqual(links(list), [{ from: 0, to: 1, passed: false }, { from: 0, to: 2, passed: true }]);
});

test("a helper added midway can wait on one already working", () => {
  const qa = extras.find((s) => s.id === "qa")!;
  const run = add(begin(scripts), qa);
  assert.equal(get(run, "qa").status, "waiting");
  assert.equal(get(run, "qa").waitingOn, "Engineer");
});
