export type Risk = "low" | "high";
export type Scope = "once" | "task" | "always";
export type ScopeStyle = "button" | "menu" | "switch";
export type CheckPosition = "start" | "end";
export type DetailsPosition = "below" | "above";
export type Status = "loading" | "pending" | "running" | "done" | "denied" | "failed" | "expired";

export interface ListItem {
  id: string;
  label: string;
  detail?: string;
  /** Why it needs a look. Flagged items start unticked. */
  flag?: string;
}

/** What sits under the bar. Every domain is one of these. */
export type Content =
  | { kind: "code"; lines: string[] }
  | { kind: "rows"; rows: [string, string][] }
  | { kind: "move"; from: [string, string]; to: [string, string] }
  | { kind: "message"; text: string }
  | { kind: "route"; start: string; stop?: string; end: string }
  | { kind: "list"; items: ListItem[] };

export type IconName = "code" | "money" | "bank" | "mail" | "robot" | "users";

export interface ApprovalRequest {
  icon: IconName;
  title: string;
  meta: string;
  /** Verb on the button: "Run", "Pay", "Send". */
  verb: string;
  risk: Risk;
  /** What "always" would cover: "npm test". Without it, "always" isn't offered. */
  covers?: string;
  warning?: string;
  /** Offer only "once". Use it until your app stores the "task" or "always" choice. */
  onceOnly?: boolean;
  content?: Content;
}

export interface Decision {
  approved: boolean;
  scope: Scope;
  /** Ticked ids, for list content. */
  items?: string[];
  /** The edited text, for message content. */
  message?: string;
}
