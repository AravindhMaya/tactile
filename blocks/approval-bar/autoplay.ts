import type { Status } from "./types.ts";

export interface Beat {
  status: Status;
  /** A button the demo is pressing. */
  press?: "approve" | "deny";
  ms: number;
}

/** The demo loop: approve and finish, deny, then a failure that is retried. */
export const SCRIPT: Beat[] = [
  { status: "loading", ms: 900 },
  { status: "pending", ms: 2200 },
  { status: "pending", press: "approve", ms: 1200 },
  { status: "running", ms: 1500 },
  { status: "done", ms: 2000 },
  { status: "pending", ms: 1800 },
  { status: "pending", press: "deny", ms: 400 },
  { status: "denied", ms: 1800 },
  { status: "pending", ms: 1600 },
  { status: "pending", press: "approve", ms: 1200 },
  { status: "running", ms: 1200 },
  { status: "failed", ms: 1800 },
  { status: "running", ms: 1200 },
  { status: "done", ms: 2000 },
];
