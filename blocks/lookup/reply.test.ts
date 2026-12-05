import assert from "node:assert/strict";
import { test } from "node:test";
import { runReply, type ReplyStatus, putBack, takeOut } from "./reply.ts";

const record = () => {
  const seen: [ReplyStatus, string][] = [];
  return { seen, report: (s: ReplyStatus, t: string) => void seen.push([s, t]) };
};
async function* chunks() {
  yield "a";
  yield "b";
}

test("streams chunks, then finishes", async () => {
  const r = record();
  await runReply(chunks, new AbortController().signal, r.report);
  assert.deepEqual(r.seen, [["thinking", ""], ["streaming", "a"], ["streaming", "ab"], ["done", "ab"]]);
});
test("accepts a plain promise", async () => {
  const r = record();
  await runReply(async () => "hi", new AbortController().signal, r.report);
  assert.deepEqual(r.seen.at(-1), ["done", "hi"]);
});
test("reports an error, including a synchronous throw", async () => {
  const r = record();
  await runReply(() => { throw new Error("no"); }, new AbortController().signal, r.report);
  assert.equal(r.seen.at(-1)![0], "error");
});
test("Stop ends a reply that never settles", async () => {
  const r = record();
  const stop = new AbortController();
  const run = runReply(() => new Promise<string>(() => {}), stop.signal, r.report);
  stop.abort();
  await run;
  assert.equal(r.seen.at(-1)![0], "stopped");
});

const a = { id: "a", messages: [{ status: "streaming" }] };
const b = { id: "b", messages: [] };

test("removes one thread and marks its running reply stopped", () => {
  const { rest, removed } = takeOut([a, b], "a");
  assert.deepEqual(rest, [b]);
  assert.equal(removed!.messages[0]!.status, "stopped");
});
test("an unknown id changes nothing", () => {
  assert.equal(takeOut([b], "x").removed, null);
});
test("undo restores, but never duplicates", () => {
  assert.equal(putBack([b], a).length, 2);
  assert.equal(putBack([a], a).length, 1);
});
