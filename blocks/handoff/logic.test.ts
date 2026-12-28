import assert from "node:assert/strict";
import { test } from "node:test";
import { amount, clean, line, settled, summary, handed, arrange } from "./logic.ts";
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

test("a report arrives when a helper finishes, and a redirect clears it", () => {
  let run = forward(begin(scripts), 5);
  assert.equal(get(run, "pm").report, scripts[0]!.report);
  run = redirect(run, "pm", "mobile only");
  assert.equal(get(run, "pm").report, undefined);
});

test("the tag says what is coming, then that it arrived", () => {
  const pm = h("pm", "working");
  const ux = { ...h("ux", "waiting"), waitingOn: pm.name, handover: "scope" };
  assert.equal(handed(ux, pm), `After ${pm.name}’s scope`);
  assert.equal(handed({ ...ux, status: "working" }, { ...pm, status: "done" }), `Got ${pm.name}’s scope`);
  // Carrying on without the other helper passes nothing over.
  assert.equal(handed({ ...ux, status: "working" }, { ...pm, status: "stopped" }), undefined);
});

test("a small group keeps its order, a crowd leads with whoever wants something", () => {
  const few = [h("a", "done"), h("b", "done"), h("c", "needs-you")];
  assert.deepEqual(arrange(few), { open: few, folded: [] });
  const many = [h("a", "done"), h("b", "working"), h("c", "failed"), h("d", "done"), h("e", "waiting"), h("f", "needs-you")];
  const { open, folded } = arrange(many);
  assert.deepEqual(open.map((x) => x.id), ["f", "c", "b", "e"]);
  assert.deepEqual(folded.map((x) => x.id), ["a", "d"]);
});

test("a crowd with one finished helper does not fold it", () => {
  const many = ["a", "b", "c", "d", "e", "f"].map((id) => h(id, id === "a" ? "done" : "working"));
  assert.equal(arrange(many).folded.length, 0);
});

test("a helper is added once", () => {
  const run = add(add(begin(scripts), extra), extra);
  assert.equal(run.helpers.length, 4);
});

test("a helper added midway can wait on one already working", () => {
  const qa = extras.find((s) => s.id === "qa")!;
  const run = add(begin(scripts), qa);
  assert.equal(get(run, "qa").status, "waiting");
  assert.equal(get(run, "qa").waitingOn, "Engineer");
});
