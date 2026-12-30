import { FAULT, MATERIALS, TOTAL, type Answer } from "./sample.ts";
import type { IntakeItem, ItemKind } from "./types.ts";

/** One moment of the demo: read everything, answer, ask for the bad one, read it again, answer in full. */
export interface Moment {
  stage: "opening" | "reading" | "answering" | "asking" | "fixing" | "correcting" | "done";
  /** Items read, or words of the answer shown. */
  n: number;
}

export interface Script {
  kind: ItemKind;
  /** Item 15 can't be used the first time. */
  problem: boolean;
  /** 100 is normal. */
  speed: number;
  /** Presses the button by itself, then starts again. */
  loop: boolean;
}

const ITEM = 210;
const REFUSED = 1250;
const WORD = 45;

export const START: Moment = { stage: "opening", n: 0 };
/** The wall tile begins just before the bad one, the moment that makes this block different. */
export const NEAR_FAULT: Moment = { stage: "reading", n: FAULT - 5 };

const words = (answer: Answer) => answer.join(" ").split(" ").length;
const answerFor = (m: Moment, s: Script): Answer => (s.problem && m.stage !== "correcting" && m.stage !== "done" ? MATERIALS[s.kind].without : MATERIALS[s.kind].complete);

/** What comes next and after how long, or null to wait for the person. */
export function next(m: Moment, s: Script, first: Moment = START): { after: number; to: Moment } | null {
  const pace = 100 / Math.max(10, s.speed);
  switch (m.stage) {
    case "opening":
      return { after: 900, to: { stage: "reading", n: 0 } };
    case "reading":
      if (m.n >= TOTAL) return { after: 350, to: { stage: "answering", n: 0 } };
      return { after: (ITEM + (s.problem && m.n === FAULT + 1 ? REFUSED : 0)) * pace, to: { stage: "reading", n: m.n + 1 } };
    case "answering":
      if (m.n < words(answerFor(m, s))) return { after: WORD, to: { ...m, n: m.n + 1 } };
      return { after: 300, to: { stage: s.problem ? "asking" : "done", n: 0 } };
    case "asking":
      return s.loop ? { after: 2800, to: { stage: "fixing", n: 0 } } : null;
    case "fixing":
      return { after: 1300, to: { stage: "correcting", n: 0 } };
    case "correcting":
      if (m.n < words(answerFor(m, s))) return { after: WORD, to: { ...m, n: m.n + 1 } };
      return { after: 300, to: { stage: "done", n: 0 } };
    case "done":
      return s.loop ? { after: 3200, to: first } : null;
  }
}

/** Every item as it stands at this moment. */
export function itemsAt(m: Moment, s: Script): IntakeItem[] {
  const { fault, pictures } = MATERIALS[s.kind];
  const fixed = m.stage === "correcting" || m.stage === "done" || !s.problem;
  const read = m.stage === "opening" ? -1 : m.stage === "reading" ? m.n : TOTAL;
  return Array.from({ length: TOTAL }, (_, i): IntakeItem => {
    const bad = i === FAULT;
    const mended = bad && (fixed || m.stage === "fixing");
    const status = bad && m.stage === "fixing" ? "reading" : i < read ? (bad && !fixed ? "failed" : "read") : i === read ? "reading" : "waiting";
    const file = mended ? "15-new" : String(i + 1).padStart(2, "0");
    return { id: `${s.kind}-${i}`, status, ...(pictures && { image: `/intake/${s.kind}-${file}.webp` }), ...(bad && fault) };
  });
}

/** The answer so far, cut to the words that have arrived. */
export function answerAt(m: Moment, s: Script): Answer {
  if (m.stage === "opening" || m.stage === "reading") return ["", ""];
  const [point, reason] = answerFor(m, s);
  const shown = m.stage === "answering" || m.stage === "correcting" ? m.n : Infinity;
  const first = point.split(" ");
  return [first.slice(0, shown).join(" "), reason.split(" ").slice(0, Math.max(0, shown - first.length)).join(" ")];
}
