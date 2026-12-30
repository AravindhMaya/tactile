import type { CheckItem, PlanStep } from "./types";

/** Sizes in px. The line is dragged across rows of one height, so a place is simple maths. */
export const ROW = 38;
export const GAP = 44;
export const PAD = 6;

const text = (value: unknown) => (typeof value === "string" ? value : "");

function unique<T extends { id: string }>(list: unknown): T[] {
  const seen = new Set<string>();
  return (Array.isArray(list) ? list : []).filter((entry): entry is T => {
    if (!entry || typeof entry !== "object" || typeof entry.id !== "string" || seen.has(entry.id)) return false;
    seen.add(entry.id);
    return true;
  });
}

export const cleanSteps = (steps: unknown): PlanStep[] => unique<PlanStep>(steps).map((s) => ({ ...s, label: text(s.label) || "Untitled step", detail: text(s.detail), check: text(s.check) }));
export const cleanItems = (items: unknown): CheckItem[] => unique<CheckItem>(items).map((i) => ({ ...i, label: text(i.label) || "Untitled", meta: text(i.meta), why: text(i.why) }));

/** How many steps are finished, which one is running, and how many can no longer be held back. */
export function progress(steps: PlanStep[]) {
  const open = steps.findIndex((s) => s.status !== "done");
  const done = open < 0 ? steps.length : open;
  const running = steps.findIndex((s) => s.status === "running");
  return { done, running, started: Math.max(done, running + 1) };
}

/**
 * Where the line can stand, counted in steps above it. Only after a step with something to check,
 * never above work that has begun, and always at the very end.
 */
export function places(steps: PlanStep[]): number[] {
  const { started } = progress(steps);
  const found = steps.flatMap((s, i) => (s.check && i + 1 >= started && i + 1 < steps.length ? [i + 1] : []));
  return [...found, steps.length];
}

/** The safe place to start: the last check before the first step that can't be undone. */
export function suggested(steps: PlanStep[]): number {
  const risky = steps.findIndex((s) => s.undoable === false);
  const checks = steps.flatMap((s, i) => (s.check && i + 1 < steps.length ? [i + 1] : []));
  const before = risky < 0 ? checks : checks.filter((n) => n <= risky);
  return before.at(-1) ?? steps.length;
}

/** Turns the app's `stop` into a place. An unknown id falls back to the safe place, not to the end. */
export function placeOf(steps: PlanStep[], stop: string | null | undefined): number {
  const at = steps.findIndex((s) => s.id === stop);
  const wanted = stop === null ? steps.length : at >= 0 && steps[at]?.check ? at + 1 : suggested(steps);
  return places(steps).find((n) => n >= wanted) ?? steps.length;
}

export const stopAt = (steps: PlanStep[], place: number): string | null => (place >= steps.length ? null : (steps[place - 1]?.id ?? null));

export const nearest = (all: number[], position: number) => all.reduce((best, n) => (Math.abs(n - position) < Math.abs(best - position) ? n : best), all[0] ?? 0);

/** One place up or down from here. Stays put at either end. */
export function shift(all: number[], from: number, by: number) {
  const at = all.indexOf(from);
  return all[Math.min(all.length - 1, Math.max(0, at + by))] ?? from;
}

export type Phase = "working" | "waiting" | "done";

export function phaseOf(steps: PlanStep[], place: number): Phase {
  const { done, running } = progress(steps);
  if (done === steps.length) return "done";
  return running < 0 && done > 0 && done === place ? "waiting" : "working";
}

/** Where every row sits once the line, and what opens under it, have made room. */
export function arrange(count: number, place: number, room: number) {
  const rows = Array.from({ length: count }, (_, i) => PAD + i * ROW + (i >= place ? room : 0));
  return { rows, line: PAD + place * ROW, height: PAD * 2 + count * ROW + room };
}

export const kept = (items: CheckItem[]) => items.filter((i) => !i.out).length;

export function goLabel(next: PlanStep | undefined, items: CheckItem[]) {
  const verb = text(next?.verb);
  if (!items.length) return verb || "Continue";
  const count = kept(items);
  return count ? `${verb || "Continue with"} ${count}` : "Nothing left";
}

export function spoken(steps: PlanStep[], phase: Phase, place: number, items: CheckItem[]) {
  if (!steps.length) return "";
  if (phase === "done") return "Done";
  if (phase === "working") return steps.find((s) => s.status === "running")?.label ?? "";
  const odd = items.filter((i) => i.why).length;
  return `Stopped. ${steps[place - 1]?.check ?? ""}.${odd ? ` ${odd} of ${items.length} look unusual.` : ""}`;
}
