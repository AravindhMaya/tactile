import type { ReactNode } from "react";

/** Where one change stands. Your app owns this and updates it from the callbacks. */
export type ChangeStatus = "review" | "kept" | "undone" | "asked";

export interface Change {
  id: string;
  /** What the agent did, in the past tense: "Deleted an old login helper". */
  title: string;
  /** Where it happened, such as a file name. */
  where?: string;
  status: ChangeStatus;
  /** Set to true only if your app can really take it back. Left out, the row says "Can't undo". */
  undoable?: boolean;
  /** The lines as they were. */
  before?: string[];
  /** The lines as they are now. */
  after?: string[];
  /** Did the agent verify this, or assume it? Left out, `note` is shown on its own. */
  checked?: boolean;
  /** What it checked or assumed: "nothing imports it". */
  note?: string;
  /** Routine changes that are undone together with this one: `{ count: 2, what: "tests" }`. */
  linked?: { count: number; what: string };
}

/** One step of the run that led here. */
export interface Step {
  label: string;
  /** Left out, the step is done. The review waits until every step is. */
  status?: "waiting" | "running" | "done";
  /** How long it took: "1.6s". */
  time?: string;
}

/** The changes that need no decision, folded into one row. */
export interface Routine {
  count: number;
  /** Shown when the row is opened: "8 files formatted". */
  items?: string[];
}

/** What both looks are given. */
export interface LayoutProps {
  steps: Step[];
  changes: Change[];
  routine?: Routine;
  /** False while the work is shown, true once the changes are. */
  reviewing: boolean;
  openId: string | null;
  routineOpen: boolean;
  previewId: string | null;
  onOpen: (id: string | null) => void;
  onRoutine: () => void;
  /** The proof and buttons for one change. */
  panel: (change: Change, note: string) => ReactNode;
}
