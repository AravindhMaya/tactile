/** Where one item stands. Your app owns this. "out" means a person chose to go on without it. */
export type ItemStatus = "waiting" | "reading" | "read" | "failed" | "out";

/** What the agent is taking in. It picks the icon and the words. */
export type ItemKind = "page" | "photo" | "email" | "row" | "call";

export interface IntakeItem {
  id: string;
  status: ItemStatus;
  /** What a person would call it: "Kestrel delivery note". Shown if it needs them. */
  name?: string;
  /** A small picture of the real thing. Left out, or if it won't load, an icon is drawn. */
  image?: string;
  /** Why it couldn't be used, in a few words: "Page 15 is blurred". */
  why?: string;
  /** The button that puts it right: "Replace", "Retake", "Unlock". */
  fix?: string;
}

export interface Words {
  one: string;
  many: string;
  /** While it works: "Reading". */
  doing: string;
  /** Once it has finished: "Read". */
  done: string;
  /** The button for several at once: "Replace all". */
  all: string;
}
