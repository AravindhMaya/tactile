// Pure helpers for Talk Aloud: words, sentences and timing. No DOM, so it can be tested.

export interface Word {
  text: string;
  /** Character offset in the spoken text. */
  start: number;
  /** Which sentence the word belongs to, from 0. */
  sentence: number;
}

/** Splits a reply into words, keeping where each starts and which sentence it is in. */
export function splitWords(text: string): Word[] {
  const words: Word[] = [];
  let sentence = 0;
  for (const m of text.matchAll(/\S+/g)) {
    words.push({ text: m[0], start: m.index, sentence });
    if (/[.?!]["')\]]*$/.test(m[0])) sentence++;
  }
  return words;
}

/** First word of each sentence. */
export function sentenceStarts(words: ReadonlyArray<Word>): number[] {
  return words.flatMap((w, i) => (i === 0 || w.sentence !== words[i - 1]?.sentence ? [i] : []));
}

/** Estimated time to say a word at 1x, in ms. Used when the browser gives no word timing. */
export function wordMs(word: string): number {
  return 230 + word.length * 42 + (/[,.;:?!]$/.test(word) ? 180 : 0);
}

/** Estimated length of the whole reply at a speed, in seconds. */
export function totalSeconds(words: ReadonlyArray<Word>, rate = 1): number {
  return words.reduce((sum, w) => sum + wordMs(w.text), 0) / 1000 / safeRate(rate);
}

/** Seconds into the reply when word `index` ends. */
export function elapsedSeconds(words: ReadonlyArray<Word>, index: number, rate = 1): number {
  let ms = 0;
  for (let i = 0; i <= Math.min(index, words.length - 1); i++) ms += wordMs(words[i]!.text);
  return ms / 1000 / safeRate(rate);
}

/** "0:07" style time. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * Which word a speech `boundary` event points at. `charIndex` counts from the start of the text
 * that was spoken, which begins at word `from`.
 */
export function wordAtChar(words: ReadonlyArray<Word>, from: number, charIndex: number): number {
  const base = words[from]?.start ?? 0;
  let found = from;
  for (let i = from; i < words.length; i++) {
    if (words[i]!.start - base <= charIndex) found = i;
    else break;
  }
  return found;
}

/** Where ← goes: the start of this sentence, or of the one before if we are at its first word. */
export function sentenceBack(words: ReadonlyArray<Word>, index: number): number {
  const starts = sentenceStarts(words);
  const before = starts.filter((s) => s < index);
  return before.length ? before[before.length - 1]! : 0;
}

/** Where → goes: the start of the next sentence, or -1 at the last one. */
export function sentenceNext(words: ReadonlyArray<Word>, index: number): number {
  return sentenceStarts(words).find((s) => s > index) ?? -1;
}

export const RATES = [1, 1.5, 2] as const;
export type Rate = (typeof RATES)[number];

/** The next speed in the cycle 1x, 1.5x, 2x. */
export function nextRate(rate: number): Rate {
  const i = RATES.indexOf(rate as Rate);
  return RATES[(i + 1) % RATES.length]!;
}

/** Speech engines accept roughly 0.1 to 10; anything else falls back to 1. */
export function safeRate(rate: number): number {
  return Number.isFinite(rate) && rate >= 0.1 && rate <= 10 ? rate : 1;
}

/** How far through the current word the voice is, 0 to 1, from when it started and its estimated length. */
export function wordProgress(startedAt: number, now: number, word: string | undefined, rate: number): number {
  if (!word) return 1;
  return Math.min(1, Math.max(0, (now - startedAt) / (wordMs(word) / safeRate(rate))));
}

export type Spot = "now" | "said" | "ahead" | "away";

/** Spotlight: how a word looks relative to the one being said. */
export function spot(words: ReadonlyArray<Word>, i: number, current: number): Spot {
  if (i === current) return "now";
  if (words[i]?.sentence !== words[current]?.sentence) return "away";
  return i < current ? "said" : "ahead";
}
