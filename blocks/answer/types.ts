import type { ReactNode } from "react";

export type AnswerStatus = "waiting" | "working" | "writing" | "done" | "stopped" | "cutoff";

export interface Source {
  title: string;
  url: string;
  /** Shown in the pill. Left out, it is taken from the url. */
  siteName?: string;
  /** Shown as written: "Dec 3", "Updated Nov 2026". */
  date?: string;
  /** The text the answer relied on. */
  passage?: string;
  /** The part of `passage` to highlight. */
  match?: string;
  /** Icon address. Left out, the site's own /favicon.ico. `null` always uses a letter. */
  icon?: string | null;
  /** "you" is one of the person's connected apps. Left out, it is a page on the web. */
  origin?: "you" | "web";
  /** For "you": what was read, e.g. "Order 4821: refund status and date". */
  read?: string;
}

/** An app the person has connected, or could connect. */
export interface ConnectedApp {
  name: string;
  /** used: read for this answer. idle: connected, not needed. off: not connected. */
  state: "used" | "idle" | "off";
  /** What was read (used) or why it would help (off). */
  note?: string;
  /** Shown beside a used app. Default "read only". */
  access?: string;
}

/** A next step under the answer. */
export interface AnswerAction {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  /** An http or https address, opened in a new tab. */
  href?: string;
}

export interface Sentence {
  text: string;
  sources?: Source[];
  /** Worked out, not read: "Dec 3 plus 5 business days". Shown when there are no sources. */
  calculated?: string;
  /** This sentence ends its paragraph. */
  break?: boolean;
  /** `false` for lead-ins and greetings that need no source. */
  claim?: boolean;
}
