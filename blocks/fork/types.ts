export type ForkType = "one" | "many" | "text";
export type ForkStatus = "asking" | "answered" | "skipped";
/** How a question looks in the chat. "auto" lets the data decide. */
export type ForkLook = "sentence" | "chips" | "list" | "text";

export interface ForkOption {
  id: string;
  label: string;
  /** What happens if this is chosen: "Sends Sam an invite. Cancel any time." */
  effect?: string;
  /** Small text on the right, such as a size or a count. */
  detail?: string;
}

/** What the agent asks. The block picks the format from it, unless `type` says otherwise. */
export interface ForkQuestion {
  question: string;
  /** One line on why the agent is asking: "This sends Sam an invite." */
  why?: string;
  /** The agent's recommendation as a sentence, with its reason: "I'd go to Lisbon. It's a direct flight. Sound right?" Its presence picks the sentence look. */
  suggest?: string;
  /** Label for the button that opens the full list from a sentence. Default "Show other options". */
  more?: string;
  /** Force a look. Left out, it is worked out from the data. */
  look?: ForkLook;
  /** Left out, it is worked out: options plus `multiple` is "many", options alone is "one", no options is "text". */
  type?: ForkType;
  multiple?: boolean;
  options?: ForkOption[];
  /** Id of the option to highlight, or ids for "many". */
  recommended?: string | string[];
  /** For "text": the value that starts in the field. */
  suggestion?: string;
  placeholder?: string;
  /** Names the action on the button: "Send invite". */
  cta?: string;
  /** What follows once answered: "Invite sent. You can cancel it any time." */
  result?: string;
  /** False when the answer can't be taken back. Hides Undo. Default true. */
  undoable?: boolean;
}

export interface ForkAnswer {
  /** Chosen option ids. Empty for a typed answer. */
  ids: string[];
  /** Typed text: the whole answer for "text" and "one", an extra for "many". */
  text?: string;
}
