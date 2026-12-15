import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAnswer, buttonLabel, describe, lookOf, optionsOf, problem, receiptText, recommendedIds, said, sentenceOf, splitAround, startingText, typeOf, yesLabel } from "./logic.ts";
import type { ForkQuestion } from "./types.ts";

const options = [
  { id: "a", label: "Tuesday, 10:00", effect: "Sends Sam an invite." },
  { id: "b", label: "Wednesday, 14:00" },
  { id: "c", label: "Thursday, 9:30" },
];
const one: ForkQuestion = { question: "Which time?", options, recommended: "a", cta: "Send invite" };
const many: ForkQuestion = { question: "Who?", options, multiple: true, recommended: ["a", "b"] };
const text: ForkQuestion = { question: "Name?", suggestion: "Weekly sync" };

test("the format follows the data unless type says otherwise", () => {
  assert.equal(typeOf(one), "one");
  assert.equal(typeOf(many), "many");
  assert.equal(typeOf(text), "text");
  assert.equal(typeOf({ ...one, type: "many" }), "many");
  assert.equal(typeOf({ ...one, type: "text" }), "text");
  assert.equal(typeOf({ ...one, type: "one", multiple: true }), "one");
});

test("a choice with no usable options falls back to text", () => {
  assert.equal(typeOf({ question: "x", type: "one", options: [] }), "text");
  assert.equal(typeOf({ question: "x", options: [null, { id: 3 }, { id: "z", label: " " }] as never }), "text");
});

test("bad and repeated options are dropped", () => {
  const clean = optionsOf({ question: "x", options: [{ id: "a", label: "A" }, { id: "a", label: "Again" }, null, { id: "b", label: "B", effect: 4 }] as never });
  assert.deepEqual(clean.map((o) => o.id), ["a", "b"]);
  assert.equal(clean[1]?.effect, undefined);
});

test("recommendations only keep real ids, and one choice keeps one", () => {
  assert.deepEqual(recommendedIds({ ...one, recommended: ["zzz", "b", "c"] }), ["b"]);
  assert.deepEqual(recommendedIds({ ...many, recommended: ["c", "zzz", "c", "a"] }), ["c", "a"]);
  assert.deepEqual(recommendedIds({ ...one, recommended: undefined }), []);
});

test("text starts from the suggestion only", () => {
  assert.equal(startingText(text), "Weekly sync");
  assert.equal(startingText(one), "");
  assert.equal(startingText({ question: "x", suggestion: 4 } as never), "");
});

test("an answer needs something, and says what is missing", () => {
  assert.equal(problem(one, [], ""), "Pick one, or skip.");
  assert.equal(problem(one, [], "  "), "Pick one, or skip.");
  assert.equal(problem(one, ["a"], ""), null);
  assert.equal(problem(one, [], "Friday"), null);
  assert.equal(problem(many, [], ""), "Pick at least one, or skip.");
  assert.equal(problem(many, [], "Sam"), null);
  assert.equal(problem(text, [], ""), "Enter an answer, or skip.");
});

test("a typed answer replaces the pick for one, and adds to many", () => {
  assert.deepEqual(buildAnswer(one, ["a"], " Friday "), { ids: [], text: "Friday" });
  assert.deepEqual(buildAnswer(many, ["a"], "Sam"), { ids: ["a"], text: "Sam" });
  assert.deepEqual(buildAnswer(many, ["a", "zzz"], ""), { ids: ["a"] });
  assert.deepEqual(buildAnswer(text, ["a"], " Sync "), { ids: [], text: "Sync" });
});

test("the button names the action", () => {
  assert.equal(buttonLabel(one, ["a"], ""), "Send invite");
  assert.equal(buttonLabel(one, [], "Friday"), "Send answer");
  assert.equal(buttonLabel({ ...one, cta: undefined }, ["a"], ""), "Continue");
  assert.equal(buttonLabel(many, ["a", "b"], ""), "Continue with 2");
  assert.equal(buttonLabel(many, ["a"], "Sam"), "Continue with 2");
  assert.equal(buttonLabel(text, [], "x"), "Send answer");
  assert.equal(buttonLabel({ ...text, cta: "Save title" }, [], "x"), "Save title");
});

test("the receipt says what was chosen and whether it was the recommendation", () => {
  assert.equal(receiptText(one, { ids: ["a"] }), "You chose Tuesday, 10:00 (my recommendation).");
  assert.equal(receiptText(one, { ids: ["b"] }), "You chose Wednesday, 14:00.");
  assert.equal(receiptText(one, { ids: [], text: "Friday" }), "You said “Friday”. I’ll work from that.");
  assert.equal(receiptText(many, { ids: ["a", "b"] }), "You chose Tuesday, 10:00 and Wednesday, 14:00 (my recommendation).");
  assert.equal(receiptText(text, { ids: [], text: "Sync" }), "You entered “Sync”.");
});

test("lists read naturally", () => {
  assert.equal(describe(many, ["a", "b", "c"]), "Tuesday, 10:00, Wednesday, 14:00 and Thursday, 9:30");
  assert.equal(describe(many, []), "");
});

const plain: ForkQuestion = { question: "Who?", options: [{ id: "a", label: "Me" }, { id: "b", label: "Us" }], recommended: "b" };
const sentence: ForkQuestion = { ...plain, suggest: "I would pick Us. Sound right?" };

test("look: a text question is text, several is a list", () => {
  assert.equal(lookOf({ question: "Why?" }), "text");
  assert.equal(lookOf({ ...plain, multiple: true }), "list");
});

test("look: short options are chips, options with effects are a list", () => {
  assert.equal(lookOf(plain), "chips");
  assert.equal(lookOf(one), "list");
});

test("look: a suggestion with a recommendation is a sentence", () => {
  assert.equal(lookOf(sentence), "sentence");
  assert.equal(lookOf({ ...sentence, recommended: undefined }), "chips");
});

test("look: an override wins, unless it cannot work", () => {
  assert.equal(lookOf(sentence, "list"), "list");
  assert.equal(lookOf(plain, "sentence"), "sentence");
  assert.equal(lookOf({ ...plain, recommended: undefined }, "sentence"), "chips");
  assert.equal(lookOf({ question: "Why?" }, "chips"), "text");
  assert.equal(lookOf(sentence, "auto"), "sentence");
});

test("sentence: the match ignores capital letters but keeps the text as written", () => {
  assert.deepEqual(splitAround("I would pick mushroom risotto.", "Mushroom risotto"), ["I would pick ", "mushroom risotto", "."]);
});

test("sentence: underlines the recommended label and names the yes button", () => {
  assert.deepEqual(splitAround("I would pick Us. Sound right?", "Us"), ["I would pick ", "Us", ". Sound right?"]);
  assert.deepEqual(splitAround("No match here", "Us"), ["No match here", "", ""]);
  assert.equal(sentenceOf(sentence).label, "Us");
  assert.equal(sentenceOf(plain).text, "Who?");
  assert.equal(yesLabel(sentence), "Yes, Us");
  assert.equal(yesLabel({ ...sentence, cta: "Go" }), "Go");
  assert.equal(yesLabel({ question: "x" }), "Yes");
});

test("said: the answer as the person would write it", () => {
  assert.equal(said(plain, { ids: ["a", "b"] }), "Me and Us");
  assert.equal(said({ question: "Why?" }, { ids: [], text: " Under $1,500 " }), "Under $1,500");
  assert.equal(said(plain, { ids: ["a"], text: "Them" }), "Me and Them");
  assert.equal(said(plain, undefined), "Skip");
  assert.equal(said(plain, { ids: ["zzz"] }), "Skip");
});
