import type { AnswerAction, AnswerStatus, ConnectedApp, Sentence, Source } from "./types.ts";

export const STATUSES: readonly AnswerStatus[] = ["waiting", "working", "writing", "done", "stopped", "cutoff"];

/** An unknown status reads as done, so a bad value never hides the answer. */
export function toStatus(raw: unknown): AnswerStatus {
  return STATUSES.includes(raw as AnswerStatus) ? (raw as AnswerStatus) : "done";
}

export const isLive = (status: AnswerStatus) => status === "waiting" || status === "working" || status === "writing";

const WORDS: Record<AnswerStatus, string> = {
  waiting: "Waiting",
  working: "Working",
  writing: "Writing the answer",
  done: "Done",
  stopped: "Stopped",
  cutoff: "The answer was cut off",
};

export function statusText(status: AnswerStatus, custom?: string): string {
  return custom?.trim() || WORDS[status];
}

/** What a screen reader hears. Fixed, so a phrase that changes every second isn't read out each time. */
export function spoken(status: AnswerStatus): string {
  return WORDS[status];
}

const num = (n: unknown, fallback: number) => (typeof n === "number" && Number.isFinite(n) ? n : fallback);

/** Blur in px, 0 to 12. */
export function clampBlur(n: unknown, fallback = 4): number {
  return Math.min(12, Math.max(0, num(n, fallback)));
}

/** How many closing words settle in, 0 to 8. */
export function clampTail(n: unknown, fallback = 3): number {
  return Math.min(8, Math.max(0, Math.round(num(n, fallback))));
}

/** Splits a sentence into the text before its last `n` words and those words. */
export function tailWords(text: string, n: number): { head: string; tail: string[] } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (n <= 0) return { head: words.join(" "), tail: [] };
  if (words.length <= n) return { head: "", tail: words };
  return { head: words.slice(0, -n).join(" "), tail: words.slice(-n) };
}

export function hostName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Only web addresses become links. */
export function safeHref(url: string): string | undefined {
  try {
    const { protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:" ? url : undefined;
  } catch {
    return undefined;
  }
}

/** "support.google.com" reads as "Google". `siteName` wins when given. */
export function siteLabel(source: Pick<Source, "siteName" | "url">): string {
  const given = source.siteName?.trim();
  if (given) return given;
  const parts = hostName(source.url).split(".").filter(Boolean);
  const name = parts.length > 1 ? parts[parts.length - 2] : parts[0];
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : "Source";
}

export function initial(label: string): string {
  return label.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() ?? "?";
}

/** Where to load the icon from. `null` means use a letter. */
export function iconUrl(source: Pick<Source, "icon" | "url">): string | null {
  if (source.icon === null) return null;
  if (source.icon) return safeHref(source.icon) ?? null;
  const href = safeHref(source.url);
  return href ? `${new URL(href).origin}/favicon.ico` : null;
}

/** Splits a passage around the part to highlight. */
export function highlight(passage: string, match?: string): [string, string, string] {
  const at = match ? passage.indexOf(match) : -1;
  if (!match || at < 0) return [passage, "", ""];
  return [passage.slice(0, at), match, passage.slice(at + match.length)];
}

/** Valid sources only, and one card per page. */
export function sourcesOf(sentence: Sentence): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const s of Array.isArray(sentence.sources) ? sentence.sources : []) {
    if (!s || typeof s !== "object") continue;
    const key = `${s.url}|${s.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

export function calculatedOf(sentence: Sentence): string {
  return sentence.calculated?.trim() ?? "";
}

/** Drops entries that aren't sentences, so one bad item never breaks the answer. */
export function cleanSentences(list: unknown): Sentence[] {
  return Array.isArray(list) ? list.filter((s): s is Sentence => Boolean(s) && typeof s === "object" && typeof (s as Sentence).text === "string" && (s as Sentence).text.trim() !== "") : [];
}

export function isUnsourced(sentence: Sentence): boolean {
  return sentence.claim !== false && sourcesOf(sentence).length === 0 && !calculatedOf(sentence);
}

export const countUnsourced = (list: Sentence[]) => list.filter(isUnsourced).length;

/** Every different source across the answer, in the order it is first used. */
export function allSources(sentences: Sentence[]): Source[] {
  return sourcesOf({ text: "", sources: sentences.flatMap((s) => sourcesOf(s)) });
}

export function isFromYou(source: Source): boolean {
  return source.origin === "you";
}

/** The apps to list: the ones passed in, or else the apps the sources say were read. Bad entries are dropped. */
export function appsOf(connected: unknown, sources: Source[]): ConnectedApp[] {
  if (Array.isArray(connected)) {
    return connected.filter((a): a is ConnectedApp => Boolean(a) && typeof a === "object" && typeof (a as ConnectedApp).name === "string" && (a as ConnectedApp).name.trim() !== "").map((a) => ({ ...a, state: a.state === "idle" || a.state === "off" ? a.state : "used" }));
  }
  return sources.filter(isFromYou).map((s) => ({ name: siteLabel(s), state: "used" as const, note: s.read }));
}

/** Next steps with a usable label. */
export function actionsOf(list: unknown): AnswerAction[] {
  return Array.isArray(list) ? list.filter((a): a is AnswerAction => Boolean(a) && typeof a === "object" && typeof (a as AnswerAction).label === "string" && (a as AnswerAction).label.trim() !== "") : [];
}

/** "4 sources · 1 guess · checked 2h ago", leaving out what is zero or missing. */
export function summary(sourceCount: number, guesses: number, checked?: string): string {
  const parts: string[] = [];
  if (sourceCount > 0) parts.push(sourceCount === 1 ? "1 source" : `${sourceCount} sources`);
  if (guesses > 0) parts.push(guesses === 1 ? "1 guess" : `${guesses} guesses`);
  if (checked?.trim()) parts.push(`checked ${checked.trim()}`);
  return parts.join(" · ");
}

export function webOf(sources: Source[]): Source[] {
  return sources.filter((s) => !isFromYou(s));
}
