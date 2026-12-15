import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, elapsedSeconds, nextRate, safeRate, sentenceBack, sentenceNext, sentenceStarts, splitWords, spot, totalSeconds, wordAtChar, wordMs, wordProgress } from "./logic.ts";

const words = splitWords("Your refund was approved. It should land soon! Check Friday?  Thanks.");

test("words keep their offsets and sentence", () => {
  assert.deepEqual(words.slice(0, 2), [{ text: "Your", start: 0, sentence: 0 }, { text: "refund", start: 5, sentence: 0 }]);
  assert.equal(words[4]!.text, "It");
  assert.equal(words[4]!.sentence, 1);
  assert.equal(words.at(-1)!.sentence, 3);
  assert.equal(words.at(-1)!.start, 62);
});

test("empty and blank text give no words", () => {
  assert.deepEqual(splitWords(""), []);
  assert.deepEqual(splitWords("   \n "), []);
  assert.deepEqual(sentenceStarts([]), []);
});

test("sentences start where expected, and a quote after a full stop still ends one", () => {
  assert.deepEqual(sentenceStarts(words), [0, 4, 8, 10]);
  assert.deepEqual(sentenceStarts(splitWords('He said "go." Then left.')), [0, 3]);
});

test("a boundary event maps to the word, also when speaking from the middle", () => {
  assert.equal(wordAtChar(words, 0, 0), 0);
  assert.equal(wordAtChar(words, 0, 6), 1);
  assert.equal(wordAtChar(words, 0, 999), words.length - 1);
  // Speaking from "It" (offset 26): char 3 of that text is "should".
  assert.equal(wordAtChar(words, 4, 3), 5);
  assert.equal(wordAtChar([], 0, 5), 0);
});

test("back goes to this sentence's start, or the one before at its first word", () => {
  assert.equal(sentenceBack(words, 6), 4);
  assert.equal(sentenceBack(words, 4), 0);
  assert.equal(sentenceBack(words, 0), 0);
  assert.equal(sentenceNext(words, 1), 4);
  assert.equal(sentenceNext(words, 11), -1);
});

test("timing grows with length and pauses at punctuation, and slows or speeds with rate", () => {
  assert.ok(wordMs("refund,") > wordMs("refund"));
  assert.ok(wordMs("approved") > wordMs("was"));
  const t = totalSeconds(words);
  assert.ok(Math.abs(totalSeconds(words, 2) - t / 2) < 1e-9);
  assert.ok(Math.abs(elapsedSeconds(words, words.length - 1) - t) < 1e-9);
  assert.equal(elapsedSeconds(words, -1), 0);
});

test("bad speeds fall back to 1x and the speed button cycles", () => {
  assert.equal(safeRate(Number.NaN), 1);
  assert.equal(safeRate(0), 1);
  assert.equal(safeRate(50), 1);
  assert.equal(safeRate(1.5), 1.5);
  assert.equal(nextRate(1), 1.5);
  assert.equal(nextRate(2), 1);
  assert.equal(nextRate(7), 1);
});

test("clock formats and never shows negative or NaN", () => {
  assert.equal(clock(7.4), "0:07");
  assert.equal(clock(75), "1:15");
  assert.equal(clock(-3), "0:00");
  assert.equal(clock(Number.NaN), "0:00");
});

test("progress through a word stays between 0 and 1", () => {
  assert.equal(wordProgress(0, 0, "word", 1), 0);
  assert.equal(wordProgress(0, 99999, "word", 1), 1);
  assert.equal(wordProgress(100, 0, "word", 1), 0);
  assert.equal(wordProgress(0, 10, undefined, 1), 1);
  assert.ok(wordProgress(0, 200, "word", 2) > wordProgress(0, 200, "word", 1));
});

test("spotlight sorts words around the one being said", () => {
  assert.equal(spot(words, 5, 5), "now");
  assert.equal(spot(words, 4, 5), "said");
  assert.equal(spot(words, 6, 5), "ahead");
  assert.equal(spot(words, 0, 5), "away");
});
