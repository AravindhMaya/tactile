import assert from "node:assert/strict";
import { test } from "node:test";
import { createAnchor, locate, seedThread } from "./text.ts";

const text = "Cache the result. Then cache the result again.";

test("trims the selection and keeps offsets true to the text", () => {
  const a = createAnchor("m", text, 5, 17)!;
  assert.equal(a.quote, "the result.");
  assert.equal(text.slice(a.start, a.end), a.quote);
});
test("ignores a selection of only whitespace", () => {
  assert.equal(createAnchor("m", text, 5, 6), null);
});
test("picks the right repeat after text is added above", () => {
  const from = text.lastIndexOf("the result");
  const a = createAnchor("m", text, from, from + 10)!;
  const edited = `Note: ${text}`;
  assert.equal(locate(a, edited)!.start, from + 6);
});
test("returns null when the excerpt is gone", () => {
  assert.equal(locate(createAnchor("m", text, 0, 5)!, "Nothing here"), null);
});

const messages = [
  { id: "q", role: "user", text: "cache it" },
  { id: "a", role: "assistant", text: "One.\n\nThen cache it." },
];

test("anchors to the assistant text as it is rendered", () => {
  const t = seedThread(messages, "cache it")!;
  assert.equal(t.anchor.messageId, "a");
  assert.equal(t.anchor.start, 9);
});
test("no match, no thread", () => {
  assert.equal(seedThread(messages, "missing"), null);
});
