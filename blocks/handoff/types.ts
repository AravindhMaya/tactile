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
  /** The name of the helper whose work it needs. Keep it after it starts, so the handover stays drawn. */
  waitingOn?: string;
  /** Asked when the status is `needs-you`. */
  question?: { text: string; options: string[] };
}

/** Someone who can be brought in. Your app says who is available; Handoff can't invent or run them. */
export interface Candidate {
  id: string;
  name: string;
  /** A suggested job, which the person can rewrite before adding. */
  task?: string;
}
