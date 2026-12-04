/* ───────────────────────── types ───────────────────────── */

export type StatusVariant = "stack" | "ticker" | "timeline" | "deck";

/** What a card shows when it opens up: a sentence, a snippet or diff, and small facts. */
export interface StepMore {
  text?: string;
  code?: string;
  chips?: string[];
}

export interface StatusStep {
  /** Short, human headline: "Found the cause". */
  label: string;
  /** Exact place or fact under the headline: "src/billing/invoice.ts · line 84". */
  detail?: string;
  /** Extra context shown when the card opens. Without it the card doesn't expand. */
  more?: StepMore;
  /** Simulated length at 1× speed, in ms. Optional. */
  ms?: number;
}

export interface AiRunningStatusProps {
  /** Strings, or `{ label, ms }` with the simulated length at 100% speed. */
  steps?: ReadonlyArray<string | StatusStep>;
  /** Look of the widget. Also the first one shown when the switcher is on. */
  variant?: StatusVariant;
  /** Colour scheme. Omit to inherit Tactile's `data-theme` from a parent. */
  fill?: "light" | "dark";
  /** Thin border around the cards. */
  stroke?: boolean;
  /** How fast steps advance, in percent. 100 is normal. */
  speed?: number;
  /** How many steps stay readable when collapsed, 1–5. The ticker ignores it. */
  visible?: number;
  /** How lively the motion feels, 0–100. Capped to a soft spring. */
  bounce?: number;
  /** What the agent is working on, shown before the step count: "Fixing invoice rounding". */
  title?: string;
  /** Label of the last item. */
  doneLabel?: string;
  /** Result shown under the last item: "1 file changed · 24 tests passed". */
  doneDetail?: string;
  /** Show the small second line under each step. Screen readers still hear it. */
  showDetail?: boolean;
  /** On the wall: reserve a slot, so the header stays put while the open list grows the tile. */
  float?: boolean;
  /** Show the Stack / Ticker / Timeline / Deck switcher under the widget. Off in compact mode. */
  showStyles?: boolean;
  /** Show the Replay button. Defaults to on, except in compact mode. */
  showReplay?: boolean;
  /** Start over by itself a moment after finishing. Defaults to on in compact mode. */
  loop?: boolean;
  /** Tighter use (wall tiles, chat bubbles): no Replay button, loops. */
  compact?: boolean;
  /** Change this value to start the sequence over. */
  replayKey?: string | number;
  onDone?: () => void;
  className?: string;
}

export const STYLES: { id: StatusVariant; label: string }[] = [
  { id: "stack", label: "Stack" },
  { id: "ticker", label: "Ticker" },
  { id: "timeline", label: "Timeline" },
  { id: "deck", label: "Deck" },
];

export const DEFAULT_STEPS: StatusStep[] = [
  {
    label: "Understood the bug",
    detail: "Invoice totals are off by a cent",
    more: { text: "You said totals are a cent off on orders with tax, mostly on larger carts.", chips: ["From your message"] },
    ms: 1000,
  },
  {
    label: "Found the cause",
    detail: "src/billing/invoice.ts · line 84",
    more: {
      text: "Each line is rounded before tax is added, so the cents drift.",
      code: "const total = Math.round(sub * rate * 100) / 100",
      chips: ["Searched 12 files", "0.4s"],
    },
    ms: 1600,
  },
  {
    label: "Checked who else uses it",
    detail: "3 callers, all safe",
    more: { text: "checkout.ts, refund.ts and export.ts all call the same helper, so one change covers them.", chips: ["Read 3 files"] },
    ms: 1300,
  },
  {
    label: "Fixing the rounding",
    detail: "Editing invoice.ts · change 1 of 2",
    more: {
      text: "Rounding once at the end instead of on every line.",
      code: "- Math.round(sub * rate * 100) / 100\n+ roundOnce(sub * rate)",
      chips: ["Editing", "1 file"],
    },
    ms: 1900,
  },
  {
    label: "Running the tests",
    detail: "24 tests in src/billing",
    more: { text: "Running the billing suite to make sure nothing else moved.", chips: ["24 tests"] },
    ms: 1500,
  },
  {
    label: "Checking the result",
    detail: "Totals now match to the cent",
    more: { text: "Re-ran the three carts from your report.", chips: ["3 carts"] },
    ms: 1200,
  },
];

export type Phase = "running" | "done" | "final";
export interface Item {
  key: string;
  label: string;
  detail?: string;
  more?: StepMore;
  phase: Phase;
  ms: number;
}
