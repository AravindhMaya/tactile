import type { Change, ChangeStatus, Routine } from "./types";

const STATUSES: ChangeStatus[] = ["review", "kept", "undone", "asked"];
/** The most lines shown on each side of a change. */
export const MAX_LINES = 6;

const lines = (v: unknown) => (Array.isArray(v) ? v.filter((l): l is string => typeof l === "string") : []);
const whole = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

/** Drop what can't be drawn, and put the changes that deserve the most care first. */
export function arrange(changes: Change[]): Change[] {
  const seen = new Set<string>();
  const good = (Array.isArray(changes) ? changes : []).filter((c) => c && typeof c.id === "string" && !seen.has(c.id) && seen.add(c.id));
  return good
    .map((c) => ({
      ...c,
      title: c.title || "Untitled change",
      status: STATUSES.includes(c.status) ? c.status : ("review" as const),
      before: lines(c.before),
      after: lines(c.after),
      linked: c.linked && whole(c.linked.count) > 0 ? { ...c.linked, count: whole(c.linked.count) } : undefined,
    }))
    .sort((a, b) => care(b) - care(a));
}

/** Can't be undone, then assumed, then the rest. It ignores status, so rows stay put as you decide. */
const care = (c: Change) => (c.undoable ? 0 : 2) + (c.checked === false ? 1 : 0);

export const waiting = (changes: Change[]) => changes.filter((c) => c.status === "review");

/** The next change to look at after `id`, going round to the top. */
export function nextAfter(changes: Change[], id?: string): string | null {
  const at = changes.findIndex((c) => c.id === id);
  const round = [...changes.slice(at + 1), ...changes.slice(0, Math.max(0, at))];
  return round.find((c) => c.status === "review")?.id ?? null;
}

export function tally(changes: Change[], routine?: Routine) {
  const total = changes.length + whole(routine?.count);
  return { total, left: waiting(changes).length, all: `${total} ${total === 1 ? "change" : "changes"}` };
}

/** The line under the title, as a screen reader hears it. */
export function spoken(changes: Change[], routine?: Routine): string {
  const { total, left, all } = tally(changes, routine);
  if (!total) return "No changes";
  if (!changes.length) return `${all}, nothing to review`;
  const undone = changes.filter((c) => c.status === "undone").length;
  return `${all}, ${left ? `${left} to review` : "all reviewed"}${undone ? `, ${undone} undone` : ""}`;
}

/** The small line under a change's title. */
export function subtitle(c: Change): string {
  if (c.status === "kept") return "Kept";
  if (c.status === "undone") return "Undone";
  if (c.status === "asked") return "Asked the agent for a fix";
  return c.undoable ? (c.where ?? "") : "Can’t undo";
}

/** What the agent verified or assumed, or what an undo did. */
export function evidence(c: Change): string {
  if (c.status === "undone") return c.linked ? `Back to how it was, with ${c.linked.count} ${c.linked.what}.` : "Back to how it was.";
  if (c.checked === undefined) return c.note ?? "";
  if (!c.note) return c.checked ? "Checked." : "Not checked.";
  return `${c.checked ? "Checked" : "Not checked"}: ${c.note}`;
}

/** The button says everything that will go. */
export const undoLabel = (c: Change) => (c.linked ? `Undo with ${c.linked.count} ${c.linked.what}` : "Undo");

/** The routine row's line. It speaks up when an undo would reach, or has reached, into it. */
export function routineLine(routine: Routine, changes: Change[], previewId?: string | null): string {
  const reach = changes.find((c) => c.id === previewId)?.linked?.count ?? 0;
  if (reach) return `${Math.min(reach, whole(routine.count))} of these will be undone too`;
  const gone = changes.reduce((n, c) => n + (c.status === "undone" ? (c.linked?.count ?? 0) : 0), 0);
  return gone ? `${Math.min(gone, whole(routine.count))} undone` : (routine.summary ?? "");
}

/** Keep long diffs short. */
export function cut(all: string[]) {
  return { shown: all.slice(0, MAX_LINES), more: Math.max(0, all.length - MAX_LINES) };
}
