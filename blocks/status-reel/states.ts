export const STATES = ["queued", "thinking", "working", "responding", "needs-input", "completed", "failed", "retrying", "paused", "stopped"] as const;
export type StatusState = (typeof STATES)[number];

export type Tone = "neutral" | "quiet" | "attention" | "success" | "danger";

/** `live` states are in progress: they animate, shimmer and count time. */
export const STATUS: Record<StatusState, { label: string; tone: Tone; live: boolean }> = {
  queued: { label: "Queued", tone: "quiet", live: false },
  thinking: { label: "Thinking", tone: "neutral", live: true },
  working: { label: "Working", tone: "neutral", live: true },
  responding: { label: "Responding", tone: "neutral", live: true },
  "needs-input": { label: "Needs input", tone: "attention", live: false },
  completed: { label: "Completed", tone: "success", live: false },
  failed: { label: "Failed", tone: "danger", live: false },
  retrying: { label: "Retrying", tone: "attention", live: true },
  paused: { label: "Paused", tone: "quiet", live: false },
  stopped: { label: "Stopped", tone: "quiet", live: false },
};

/** Anything unknown shows as queued rather than breaking the screen. */
export const toState = (value: unknown): StatusState => (STATES.includes(value as StatusState) ? (value as StatusState) : "queued");

/** 12 -> "12s", 75 -> "1m 15s". */
export const elapsed = (seconds: number) => (seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`);
