import type { Helper, HelperStatus } from "./types.ts";

const STATUSES: HelperStatus[] = ["queued", "waiting", "working", "needs-you", "failed", "stopped", "done"];

/** Real apps send holes and unknown values; keep what can be shown. */
export function clean(helpers: unknown): Helper[] {
  if (!Array.isArray(helpers)) return [];
  const seen = new Set<string>();
  return helpers.filter((h): h is Helper => {
    if (!h || typeof h.id !== "string" || typeof h.name !== "string" || seen.has(h.id)) return false;
    seen.add(h.id);
    return true;
  }).map((h) => (STATUSES.includes(h.status) ? h : { ...h, status: "queued" }));
}

export const amount = (value: unknown): number => (typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

/** Nothing left to wait for. A failed helper is not settled: retry it or skip it. */
export const settled = (helpers: Helper[]): boolean => helpers.length > 0 && helpers.every((h) => h.status === "done" || h.status === "stopped");

const plural = (n: number) => `${n} ${n === 1 ? "helper" : "helpers"}`;

/** One line for the whole group. What needs the person comes first. */
export function summary(helpers: Helper[]): { text: string; tone: "plain" | "ask" | "fail" | "done" } {
  if (helpers.length === 0) return { text: "No helpers yet", tone: "plain" };
  const asking = helpers.filter((h) => h.status === "needs-you");
  if (asking.length) return { text: asking.length === 1 ? `${asking[0]!.name} needs you` : `${asking.length} helpers need you`, tone: "ask" };
  const failed = helpers.filter((h) => h.status === "failed");
  if (failed.length) return { text: failed.length === 1 ? `${failed[0]!.name} failed` : `${failed.length} helpers failed`, tone: "fail" };
  if (settled(helpers)) {
    const done = helpers.filter((h) => h.status === "done").length;
    const stopped = helpers.length - done;
    return { text: `${plural(done)} done${stopped ? `, ${stopped} stopped` : ""}`, tone: "done" };
  }
  const left = helpers.filter((h) => h.status !== "done" && h.status !== "stopped").length;
  return { text: `Waiting on ${plural(left)}`, tone: "plain" };
}

/** The short line on a helper's card. */
export function line(h: Helper): string {
  if (h.status === "done") return h.result || "Done";
  if (h.status === "needs-you") return "Needs you";
  if (h.status === "failed") return "Failed";
  if (h.status === "stopped") return "Stopped";
  if (h.status === "waiting") return h.waitingOn ? `Waiting on ${h.waitingOn}` : "Waiting";
  if (h.status === "queued") return "Queued";
  return h.detail || "Working";
}

/**
 * The tag for work passed between two helpers: "After PM’s scope" while it waits, then
 * "Got PM’s scope" while it works. Nothing is claimed if the other one never finished.
 */
export function handed(h: Helper, from: Helper | undefined) {
  if (!from) return undefined;
  const what = h.handover ? `${from.name}’s ${h.handover}` : from.name;
  if (h.status === "waiting") return `After ${what}`;
  if (h.status === "working" && from.status === "done") return h.handover ? `Got ${what}` : `Got ${from.name}’s work`;
  return undefined;
}

/** From this many helpers on, the list is reordered and the finished ones are folded away. */
export const CROWD = 6;

const URGENCY: Partial<Record<HelperStatus, number>> = { "needs-you": 0, failed: 1 };

/**
 * A crowd puts whoever wants something first and sets the finished ones aside. Smaller groups
 * stay as they were sent, since nothing in them is hard to find.
 */
export function arrange(helpers: Helper[]) {
  if (helpers.length < CROWD) return { open: helpers, folded: [] as Helper[] };
  const done = helpers.filter((h) => h.status === "done");
  // Folding a single one would save nothing.
  const folded = done.length > 1 ? done : [];
  const open = helpers.filter((h) => !folded.includes(h)).sort((a, b) => (URGENCY[a.status] ?? 2) - (URGENCY[b.status] ?? 2));
  return { open, folded };
}
