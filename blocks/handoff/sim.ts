// A pretend set of agents for the demo. Pure, so it can be tested; a real app sends its own helpers.
import type { Helper } from "./types.ts";

export interface Script {
  id: string;
  name: string;
  task: string;
  seconds: number;
  /** What it says while working, in order. */
  steps: string[];
  result: string;
  report?: string;
  waitsFor?: string;
  handover?: string;
  ask?: { at: number; text: string; options: string[] };
  fail?: { at: number; why: string };
}

export interface Run {
  helpers: Helper[];
  /** Ids that have already had their one question or failure. */
  asked: string[];
  failed: string[];
}

const doing = (s: Script, progress: number) => s.steps[Math.min(s.steps.length - 1, Math.floor(progress * s.steps.length))] ?? "Working";

export function begin(scripts: Script[]): Run {
  return {
    asked: [],
    failed: [],
    helpers: scripts.map((s) => {
      const after = scripts.find((o) => o.id === s.waitsFor);
      const base = { id: s.id, name: s.name, task: s.task, progress: 0 };
      return after ? { ...base, status: "waiting", waitingOn: after.name, handover: s.handover } : { ...base, status: "working", detail: doing(s, 0) };
    }),
  };
}

/** Move every helper on by `seconds`. */
export function step(run: Run, scripts: Script[], seconds: number): Run {
  const asked = [...run.asked];
  const failed = [...run.failed];
  const helpers = run.helpers.map((h): Helper => {
    const s = scripts.find((o) => o.id === h.id);
    if (!s) return h;
    if (h.status === "waiting") {
      const first = run.helpers.find((o) => o.id === s.waitsFor);
      return !first || first.status === "done" || first.status === "stopped" ? { ...h, status: "working", detail: doing(s, 0) } : h;
    }
    if (h.status !== "working") return h;
    const progress = Math.min(1, (h.progress ?? 0) + seconds / s.seconds);
    if (s.ask && !asked.includes(s.id) && progress >= s.ask.at) {
      asked.push(s.id);
      return { ...h, progress: s.ask.at, status: "needs-you", question: { text: s.ask.text, options: s.ask.options } };
    }
    if (s.fail && !failed.includes(s.id) && progress >= s.fail.at) {
      failed.push(s.id);
      return { ...h, progress: s.fail.at, status: "failed", detail: s.fail.why };
    }
    if (progress >= 1) return { ...h, progress: 1, status: "done", result: h.result ?? s.result, report: s.report };
    // A redirect stays on the card until the work is well past it.
    return { ...h, progress, detail: h.detail?.startsWith("Now: ") ? h.detail : doing(s, progress) };
  });
  return { helpers, asked, failed };
}

const change = (run: Run, id: string, next: (h: Helper) => Helper): Run => ({ ...run, helpers: run.helpers.map((h) => (h.id === id ? next(h) : h)) });

export const answer = (run: Run, id: string, said: string): Run =>
  change(run, id, (h) => (h.status === "needs-you" ? { ...h, status: "working", question: undefined, detail: `Now: ${said}` } : h));

/** A new instruction sends a helper part of the way back. One that had finished starts working again. */
export const redirect = (run: Run, id: string, said: string): Run =>
  change(run, id, (h) => (h.status === "stopped" ? h : { ...h, status: "working", question: undefined, result: undefined, report: undefined, progress: Math.min(h.progress ?? 0, 0.35), detail: `Now: ${said}` }));

export const stop = (run: Run, id: string): Run => change(run, id, (h) => (h.status === "done" ? h : { ...h, status: "stopped", question: undefined }));

export const retry = (run: Run, id: string): Run =>
  change(run, id, (h) => (h.status === "failed" || h.status === "stopped" ? { ...h, status: "working", detail: "Trying again" } : h));

export function add(run: Run, script: Script): Run {
  if (run.helpers.some((h) => h.id === script.id)) return run;
  const [joined] = begin([script]).helpers;
  const first = run.helpers.find((h) => h.id === script.waitsFor);
  if (!joined) return run;
  if (!first) return { ...run, helpers: [...run.helpers, joined] };
  const waiting: Helper = { id: joined.id, name: joined.name, task: joined.task, progress: 0, status: "waiting", waitingOn: first.name, handover: script.handover };
  return { ...run, helpers: [...run.helpers, waiting] };
}
