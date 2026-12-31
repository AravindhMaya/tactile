import type { IntakeItem, ItemKind, ItemStatus, Words } from "./types";

const STATUSES: ItemStatus[] = ["waiting", "reading", "read", "failed", "out"];

export const WORDS: Record<ItemKind, Words> = {
  page: { one: "page", many: "pages", doing: "Reading", done: "Read", all: "Replace all" },
  photo: { one: "photo", many: "photos", doing: "Checking", done: "Checked", all: "Retake all" },
  email: { one: "email", many: "emails", doing: "Reading", done: "Read", all: "Unlock all" },
  row: { one: "row", many: "rows", doing: "Checking", done: "Checked", all: "Fill in all" },
  call: { one: "call", many: "calls", doing: "Listening to", done: "Heard", all: "Upload all" },
};

/** Anything unknown is treated as a page. */
export const toKind = (kind: unknown): ItemKind => (Object.hasOwn(WORDS, String(kind)) ? (kind as ItemKind) : "page");

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);

/** Drops what can't be shown and repeats of the same id. An unknown status counts as waiting. */
export function clean(items: IntakeItem[] | undefined): IntakeItem[] {
  const seen = new Set<string>();
  return (Array.isArray(items) ? items : []).flatMap((item) => {
    if (!item || typeof item.id !== "string" || seen.has(item.id)) return [];
    seen.add(item.id);
    const status = STATUSES.includes(item.status) ? item.status : "waiting";
    return [{ id: item.id, status, name: text(item.name), image: text(item.image), why: text(item.why), fix: text(item.fix) }];
  });
}

/** The words for this kind, with any of your own that are usable. */
export function toWords(kind: ItemKind, own: Partial<Words> = {}): Words {
  const base = WORDS[kind];
  return { one: text(own.one) ?? base.one, many: text(own.many) ?? base.many, doing: text(own.doing) ?? base.doing, done: text(own.done) ?? base.done, all: text(own.all) ?? base.all };
}

export interface Progress {
  total: number;
  read: number;
  failed: number;
  /** Left out by a person. */
  out: number;
  /** The item in the slot now. -1 if there is nothing to show. */
  at: number;
  /** The one after it. -1 at the end. */
  next: number;
  /** Everything has had its turn. A second try does not undo this. */
  finished: boolean;
}

/** `tried` holds the ids that have failed at least once. */
export function progress(items: IntakeItem[], tried: ReadonlySet<string> = new Set()): Progress {
  const count = (status: ItemStatus) => items.filter((i) => i.status === status).length;
  const pending = (i: IntakeItem) => i.status === "reading" || i.status === "waiting";
  const reading = items.findIndex((i) => i.status === "reading");
  const at = reading >= 0 ? reading : items.findIndex((i) => i.status === "waiting");
  return {
    total: items.length,
    read: count("read"),
    failed: count("failed"),
    out: count("out"),
    at: at >= 0 ? at : items.reduce((last, i, n) => (i.status === "read" ? n : last), -1),
    next: at < 0 ? -1 : items.findIndex((i, n) => n > at && i.status === "waiting"),
    finished: items.length > 0 && items.every((i) => !pending(i) || tried.has(i.id)),
  };
}

const plural = (n: number, w: Words) => `${n} ${n === 1 ? w.one : w.many}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The one line people see. */
export function line(items: IntakeItem[], p: Progress, w: Words, title?: string): string {
  if (p.total === 0) return title ?? "";
  if (p.finished) {
    const again = items.findIndex((i) => i.status === "reading" || i.status === "waiting");
    if (again >= 0) return `${w.doing} ${w.one} ${again + 1} again`;
    if (p.failed + p.out === 0) return p.total === 1 ? `${w.done} the ${w.one}` : `${w.done} all ${plural(p.total, w)}`;
    return `${w.done} ${p.read} of ${plural(p.total, w)}${p.out > 0 ? ` · ${p.out} left out` : ""}`;
  }
  if (p.read + p.failed === 0 && items.every((i) => i.status === "waiting")) return `${w.doing} ${title || plural(p.total, w)}`;
  // The verb makes way for the count, so the line stays on one line on a phone.
  return p.failed > 0 ? `${capital(w.one)} ${p.at + 1} of ${p.total} · ${p.failed} set aside` : `${w.doing} ${w.one} ${p.at + 1} of ${p.total}`;
}

/** For screen readers: the start, a problem and the end. Not every item. */
export function spoken(items: IntakeItem[], p: Progress, w: Words): string {
  if (p.total === 0) return "";
  const bad = items.filter((i) => i.status === "failed");
  const what = bad.length === 1 ? `: ${[bad[0]!.name, bad[0]!.why].filter(Boolean).join(", ") || `${w.one} ${items.indexOf(bad[0]!) + 1}`}` : "";
  if (!p.finished) return `${w.doing} ${plural(p.total, w)}${bad.length ? `. ${bad.length} set aside${what}` : ""}`;
  return `${line(items, p, w)}${bad.length ? `. ${bad.length} ${bad.length === 1 ? "needs" : "need"} you${what}` : ""}`;
}
