/** Where one step stands. Your app owns this and updates it as the agent works. */
export type StepStatus = "waiting" | "running" | "done";

export interface PlanStep {
  id: string;
  /** What the agent will do: "Write the reminders". */
  label: string;
  /** Left out, the step is waiting. */
  status?: StepStatus;
  /** A live count or a result: "9 of 14", "14 drafts". */
  detail?: string;
  /** What a person can check once this step is done: "You check the drafts". The line can only stop after a step that has one. */
  check?: string;
  /** Set to false if this step can't be taken back. The line starts above the first of these. */
  undoable?: boolean;
  /** The word on the button that starts this step: "Send". Left out, it reads "Continue with". */
  verb?: string;
}

/** One thing the agent made that is waiting to be checked. */
export interface CheckItem {
  id: string;
  label: string;
  /** A short fact beside the name: "$6,400". */
  meta?: string;
  /** Why it deserves a look. Items with a reason are shown first, the rest are folded away. */
  why?: string;
  /** True once the person has left it out. */
  out?: boolean;
}
