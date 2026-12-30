import assert from "node:assert/strict";
import { test } from "node:test";
import { answerAt, faultsOf, fix, itemsAt, leaveOut, NEAR_FAULT, next, START, undo, type Moment, type Script } from "./demo.ts";
import { clean, line, progress, spoken, toKind, toWords, WORDS } from "./logic.ts";
import { FAULT, MATERIALS, TOTAL } from "./sample.ts";
import type { IntakeItem, ItemKind, ItemStatus } from "./types.ts";

const list = (...statuses: ItemStatus[]): IntakeItem[] => statuses.map((status, i) => ({ id: `${i}`, status }));
const say = (items: IntakeItem[], tried?: Set<string>, title?: string) => line(items, progress(items, tried), WORDS.page, title);

test("clean: survives bad data", () => {
  const items = clean([null as never, { id: "a", status: "nope" as never }, { id: "a", status: "read" }, { id: 4 as never, status: "read" }, { id: "b", status: "failed" }]);
  assert.deepEqual(items.map((i) => [i.id, i.status]), [["a", "waiting"], ["b", "failed"]]);
  assert.deepEqual(clean(undefined), []);
  assert.deepEqual(clean("x" as never), []);
  assert.equal(toKind("nope"), "page");
  assert.equal(toKind("toString"), "page");
  assert.equal(clean([{ id: "c", status: "read", image: 5 as never }])[0]!.image, undefined);
  assert.equal(toWords("page", { one: "", many: "scans" }).one, "page");
  assert.equal(toWords("page", { many: "scans" }).many, "scans");
});

test("progress: follows the item being read, even out of order", () => {
  assert.equal(progress(list("read", "reading", "waiting")).at, 1);
  assert.equal(progress(list("read", "waiting", "reading")).at, 2);
  assert.equal(progress(list("read", "read", "failed")).at, 1);
  assert.equal(progress(list("failed")).at, -1);
  assert.deepEqual(progress([]), { total: 0, read: 0, failed: 0, out: 0, at: -1, next: -1, finished: false });
});

test("line: starts with the title, then counts, then sums up", () => {
  assert.equal(say(list("waiting", "waiting"), undefined, "December bills"), "Reading December bills");
  assert.equal(say(list("read", "reading", "waiting")), "Reading page 2 of 3");
  assert.equal(say(list("failed", "reading", "waiting")), "Page 2 of 3 · 1 set aside");
  assert.equal(say(list("read", "failed")), "Read 1 of 2 pages");
  assert.equal(say(list("read", "read")), "Read all 2 pages");
  assert.equal(say(list("read")), "Read the page");
  assert.equal(say(list("read", "out")), "Read 1 of 2 pages · 1 left out");
  assert.equal(say(list("read", "failed", "out")), "Read 1 of 3 pages · 1 left out");
});

test("a second try keeps the reading finished, so other items stay on show", () => {
  const items = list("read", "reading", "failed");
  assert.equal(progress(items).finished, false);
  const tried = new Set(["1", "2"]);
  assert.equal(progress(items, tried).finished, true);
  assert.equal(say(items, tried), "Reading page 2 again");
});

test("spoken: names the one item, counts several, and is silent about each sheet", () => {
  const bad: IntakeItem[] = [...list("read"), { id: "n", status: "failed", name: "Kestrel delivery note", why: "Page 15 is blurred" }];
  assert.equal(spoken(bad, progress(bad), WORDS.page), "Read 1 of 2 pages. 1 needs you: Kestrel delivery note, Page 15 is blurred");
  const early = list("read", "reading", "waiting");
  const later = list("read", "read", "reading");
  assert.equal(spoken(early, progress(early), WORDS.page), spoken(later, progress(later), WORDS.page));
  const two = list("failed", "failed", "read");
  assert.equal(spoken(two, progress(two), WORDS.page), "Read 1 of 3 pages. 2 need you");
});

/** Plays the demo to its end, or for one lap of the loop. */
function play(script: Script, first: Moment = START): Moment[] {
  const seen = [first];
  for (let i = 0; i < 300; i++) {
    const step = next(seen.at(-1)!, script, first);
    if (!step || (i > 0 && step.to === first)) break;
    seen.push(step.to);
  }
  return seen;
}

test("demo: stops at the bad item and waits for a person", () => {
  const script: Script = { kind: "page", problem: "one", speed: 100, loop: false };
  const end = play(script).at(-1)!;
  assert.equal(end.stage, "asking");
  assert.deepEqual(itemsAt(end, script).filter((i) => i.status !== "read").map((i) => i.id), [`page-${FAULT}`]);
  assert.match(answerAt(end, script).join(" "), /on hold/);
  const fixed = play(script, fix(end, [FAULT])).at(-1)!;
  assert.equal(fixed.stage, "done");
  assert.ok(itemsAt(fixed, script).every((i) => i.status === "read"));
  assert.match(answerAt(fixed, script).join(" "), /all 8/);
});

test("demo: with no problem it never asks, and the tile plays a whole lap", () => {
  assert.ok(play({ kind: "call", problem: "none", speed: 100, loop: false }).every((m) => m.stage !== "asking"));
  const lap = play({ kind: "photo", problem: "one", speed: 100, loop: true }, NEAR_FAULT);
  assert.equal(lap.at(-1)!.stage, "done");
  assert.equal(itemsAt(NEAR_FAULT, { kind: "photo", problem: "one", speed: 100, loop: true }).length, TOTAL);
});

const KINDS = Object.keys(MATERIALS) as ItemKind[];

test("left out counts as finished, and undo puts it back", () => {
  const script: Script = { kind: "page", problem: "many", speed: 100, loop: false };
  const all = faultsOf(script).map((f) => f.at);
  const end = play(script).at(-1)!;
  assert.equal(itemsAt(end, script).filter((i) => i.status === "failed").length, 6);
  const out = leaveOut(end, all);
  assert.equal(progress(itemsAt(out, script)).finished, true);
  assert.equal(say(itemsAt(out, script)), "Read 18 of 24 pages · 6 left out");
  // Leaving something out teaches the agent nothing, so its answer stays the same.
  assert.deepEqual(answerAt(out, script), answerAt(end, script));
  assert.deepEqual(itemsAt(undo(out), script), itemsAt(end, script));
});

test("demo: for every kind, the six are different items and the answers add up", () => {
  for (const kind of KINDS) {
    const { faults, partly, without } = MATERIALS[kind];
    assert.equal(new Set(faults.map((f) => f.at)).size, 6);
    assert.equal(faults[0]!.at, FAULT);
    // The sum with only the first one missing agrees with the sentence written for it.
    const numbers = (text: string) => text.match(/\d[\d,]*/g)?.join(" ");
    if (kind !== "photo") assert.equal(numbers(partly([FAULT])[0]), numbers(without[0]), kind);
  }
  assert.match(MATERIALS.photo.partly([FAULT])[1], /1 area clearly, so I’ve held back \$600/);
  assert.match(MATERIALS.page.partly(MATERIALS.page.faults.map((f) => f.at))[0], /^3 of the 8 invoices are ready to pay, \$18,080\.$/);
});

test("demo: fixing one of several asks again for the rest, then finishes", () => {
  const script: Script = { kind: "page", problem: "many", speed: 100, loop: false };
  const end = play(script).at(-1)!;
  const [first, ...rest] = faultsOf(script).map((f) => f.at);
  const after = play(script, fix(end, [first!])).at(-1)!;
  assert.equal(after.stage, "asking");
  assert.equal(itemsAt(after, script).filter((i) => i.status === "failed").length, 5);
  assert.equal(play(script, fix(after, rest)).at(-1)!.stage, "done");
  assert.equal(next({ stage: "closed", n: 4 }, script), null);
});
