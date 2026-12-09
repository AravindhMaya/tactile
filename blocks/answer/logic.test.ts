import assert from "node:assert/strict";
import { test } from "node:test";
import { actionsOf, allSources, appsOf, calculatedOf, cleanSentences, clampBlur, clampTail, countUnsourced, highlight, iconUrl, initial, isLive, safeHref, siteLabel, sourcesOf, summary, spoken, statusText, tailWords, toStatus } from "./logic.ts";
import type { Sentence } from "./types.ts";

test("the last words of a sentence are split off", () => {
  assert.deepEqual(tailWords("Your refund was issued on Dec 3.", 3), { head: "Your refund was issued", tail: ["on", "Dec", "3."] });
  assert.deepEqual(tailWords("Short one", 3), { head: "", tail: ["Short", "one"] });
  assert.deepEqual(tailWords("  Spaced \n out   text  ", 1), { head: "Spaced out", tail: ["text"] });
  assert.deepEqual(tailWords("Keep it all", 0), { head: "Keep it all", tail: [] });
  assert.deepEqual(tailWords("", 3), { head: "", tail: [] });
});

test("blur and tail are kept in range, and bad numbers fall back", () => {
  assert.equal(clampBlur(99), 12);
  assert.equal(clampBlur(-3), 0);
  assert.equal(clampBlur(NaN), 4);
  assert.equal(clampBlur(undefined, 6), 6);
  assert.equal(clampTail(2.6), 3);
  assert.equal(clampTail(50), 8);
  assert.equal(clampTail("x"), 3);
});

test("an unknown status reads as done", () => {
  assert.equal(toStatus("nope"), "done");
  assert.equal(toStatus(undefined), "done");
  assert.equal(toStatus("writing"), "writing");
  assert.equal(isLive("working"), true);
  assert.equal(isLive("cutoff"), false);
});

test("status wording", () => {
  assert.equal(statusText("working", " Checking the refund "), "Checking the refund");
  assert.equal(statusText("working"), "Working");
  assert.equal(spoken("writing"), "Writing the answer");
});

test("site name comes from the address unless given", () => {
  assert.equal(siteLabel({ url: "https://support.google.com/a/b" }), "Google");
  assert.equal(siteLabel({ url: "https://www.openai.com" }), "Openai");
  assert.equal(siteLabel({ url: "https://localhost:3000" }), "Localhost");
  assert.equal(siteLabel({ url: "not a url" }), "Source");
  assert.equal(siteLabel({ url: "https://x.com", siteName: " Acme " }), "Acme");
  assert.equal(initial("Acme"), "A");
  assert.equal(initial("123"), "1");
  assert.equal(initial("!!"), "?");
});

test("only web addresses become links or icons", () => {
  assert.equal(safeHref("javascript:alert(1)"), undefined);
  assert.equal(safeHref("data:text/html,x"), undefined);
  assert.equal(safeHref("nope"), undefined);
  assert.equal(safeHref("https://a.com/x"), "https://a.com/x");
  assert.equal(iconUrl({ url: "https://a.com/x/y" }), "https://a.com/favicon.ico");
  assert.equal(iconUrl({ url: "https://a.com", icon: null }), null);
  assert.equal(iconUrl({ url: "https://a.com", icon: "https://cdn.a.com/i.png" }), "https://cdn.a.com/i.png");
  assert.equal(iconUrl({ url: "https://a.com", icon: "javascript:x" }), null);
  assert.equal(iconUrl({ url: "nope" }), null);
});

test("the matched part of a passage is split out", () => {
  assert.deepEqual(highlight("Refunds take 3 to 5 days.", "3 to 5 days"), ["Refunds take ", "3 to 5 days", "."]);
  assert.deepEqual(highlight("Nothing here", "missing"), ["Nothing here", "", ""]);
  assert.deepEqual(highlight("Plain"), ["Plain", "", ""]);
});

test("duplicate and broken sources are dropped", () => {
  const a = { title: "A", url: "https://a.com" };
  assert.deepEqual(sourcesOf({ text: "x", sources: [a, a, null as never, a] }), [a]);
  assert.deepEqual(sourcesOf({ text: "x", sources: "no" as never }), []);
  assert.deepEqual(sourcesOf({ text: "x" }), []);
});

test("only real claims without a source are counted", () => {
  const list: Sentence[] = [
    { text: "Sourced", sources: [{ title: "A", url: "https://a.com" }] },
    { text: "Calculated", calculated: "1 + 1" },
    { text: "Hello!", claim: false },
    { text: "Unsourced" },
    { text: "Empty list", sources: [] },
    { text: "Blank calc", calculated: "  " },
  ];
  assert.equal(countUnsourced(list), 3);
  assert.equal(calculatedOf({ text: "x", calculated: " sum " }), "sum");
});

test("entries that aren't sentences are removed", () => {
  assert.deepEqual(cleanSentences([{ text: "ok" }, null, 5, { text: "" }, { text: 3 }, { text: "  " }]), [{ text: "ok" }]);
  assert.deepEqual(cleanSentences(undefined), []);
});

test("sources are counted once across the whole answer", () => {
  const a = { title: "A", url: "https://a.example" };
  const b = { title: "B", url: "https://b.example", origin: "you" as const, read: "One email" };
  const list: Sentence[] = [{ text: "x", sources: [a, b] }, { text: "y", sources: [a] }, { text: "z" }];
  assert.equal(allSources(list).length, 2);
  assert.deepEqual(appsOf(undefined, allSources(list)), [{ name: "B", state: "used", note: "One email" }]);
});

test("connected apps drop bad entries and fix unknown states", () => {
  const apps = appsOf([null, 3, { name: " " }, { name: "Gmail", state: "nope" }, { name: "Bank", state: "off" }], []);
  assert.deepEqual(apps.map((a) => [a.name, a.state]), [["Gmail", "used"], ["Bank", "off"]]);
  assert.deepEqual(appsOf("no", []), []);
});

test("actions need a label", () => {
  assert.equal(actionsOf([{ label: "Call" }, { label: "" }, null, 4]).length, 1);
  assert.deepEqual(actionsOf(undefined), []);
});

test("the summary line leaves out what is zero", () => {
  assert.equal(summary(4, 1, "2h ago"), "4 sources · 1 guess · checked 2h ago");
  assert.equal(summary(1, 0), "1 source");
  assert.equal(summary(0, 2), "2 guesses");
  assert.equal(summary(0, 0, "  "), "");
});
