/** Where one helper is. `queued` and `waiting` have not started. */
export type HelperStatus = "queued" | "waiting" | "working" | "needs-you" | "failed" | "stopped" | "done";

export interface Helper {
  id: string;
  name: string;
  /** What this helper was asked to do. */
  task?: string;
  status: HelperStatus;
  /** What it is doing now, or why it stopped or failed. */
  detail?: string;
  /** 0 to 1. Leave it out when you don't know. */
  progress?: number;
  /** A few words shown once it is done. */
  result?: string;
  /** The full answer. With it, a done helper's card opens to read it. */
  report?: string;
  /** The name of the helper whose work it needs. Keep it after it starts, to show the work arrived. */
  waitingOn?: string;
  /** What it takes from that helper, such as "scope". */
  handover?: string;
  /** Asked when the status is `needs-you`. */
  question?: { text: string; options: string[] };
}
