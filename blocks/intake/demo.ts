import { FAULT, MATERIALS, TOTAL, type Answer, type Fault } from "./sample.ts";
import type { IntakeItem, ItemKind } from "./types.ts";

/** One moment of the demo: read everything, answer, ask for what is missing, read it again, answer in full. */
export interface Moment {
  stage: "opening" | "reading" | "answering" | "asking" | "fixing" | "correcting" | "done" | "closed";
  /** Items read, or words of the answer shown. */
  n: number;
  /** Items being read again, put right, and left out, counting from 0. */
  again?: number[];
  fixed?: number[];
  out?: number[];
}

export type Problem = "none" | "one" | "many";

export interface Script {
  kind: ItemKind;
  /** How many items can't be used the first time: none, one or six. */
  problem: Problem;
  /** 100 is normal. */
  speed: number;
  /** Presses the button by itself, then starts again. */
  loop: boolean;
}

const ITEM = 210;
/** The wall tile gets to the answer sooner. */
const ITEM_ON_TILE = 130;
const REFUSED = 1250;
/** With several bad ones there is less time for each. */
const REFUSED_OFTEN = 750;
const WORD = 45;

export const START: Moment = { stage: "opening", n: 0 };
/** The wall tile begins just before the bad one, the moment that makes this block different. */
export const NEAR_FAULT: Moment = { stage: "reading", n: FAULT - 3 };

export const faultsOf = ({ kind, problem }: Pick<Script, "kind" | "problem">): Fault[] => MATERIALS[kind].faults.slice(0, problem === "many" ? undefined : problem === "none" ? 0 : 1);
const missing = (m: Moment, s: Script) => faultsOf(s).filter((f) => !m.fixed?.includes(f.at)).map((f) => f.at);
const words = (answer: Answer) => answer.join(" ").split(" ").length;

/** What the agent can say without the items it doesn't have. Leaving one out changes nothing it knows. */
function answerFor(m: Moment, s: Script): Answer {
  const { complete, without, partly } = MATERIALS[s.kind];
  const gone = missing(m, s);
  return gone.length === 0 ? complete : gone.length === 1 && gone[0] === FAULT ? without : partly(gone);
}

/** A person's choice: read these again, leave them out, or undo that. */
export const fix = (m: Moment, items: number[]): Moment => ({ ...m, stage: "fixing", n: 0, again: [...(m.again ?? []), ...items], out: m.out?.filter((at) => !items.includes(at)) });
export const leaveOut = (m: Moment, items: number[]): Moment => ({ ...m, out: [...(m.out ?? []), ...items] });
export const undo = (m: Moment): Moment => ({ ...m, out: [] });

/** What comes next and after how long, or null to wait for the person. */
export function next(m: Moment, s: Script, first: Moment = START): { after: number; to: Moment } | null {
  const pace = 100 / Math.max(10, s.speed);
  const gone = missing(m, s);
  switch (m.stage) {
    case "opening":
      return { after: 900, to: { stage: "reading", n: 0 } };
    case "reading": {
      if (m.n >= TOTAL) return { after: 350, to: { stage: "answering", n: 0 } };
      const pause = gone.includes(m.n - 1) ? (gone.length > 1 ? REFUSED_OFTEN : REFUSED) : 0;
      return { after: ((s.loop ? ITEM_ON_TILE : ITEM) + pause) * pace, to: { stage: "reading", n: m.n + 1 } };
    }
    case "answering":
    case "correcting":
      if (m.n < words(answerFor(m, s))) return { after: WORD, to: { ...m, n: m.n + 1 } };
      return { after: 300, to: { ...m, stage: gone.length > 0 ? "asking" : "done", n: 0 } };
    case "asking":
      return s.loop ? { after: 2800, to: fix(m, gone) } : null;
    case "fixing":
      return { after: 1300, to: { ...m, stage: "correcting", n: 0, again: [], fixed: [...(m.fixed ?? []), ...(m.again ?? [])] } };
    case "done":
      return s.loop ? { after: 3200, to: first } : null;
    case "closed":
      return null;
  }
}

/** Every item as it stands at this moment. */
export function itemsAt(m: Moment, s: Script): IntakeItem[] {
  const { pictures, fix: label } = MATERIALS[s.kind];
  const faults = faultsOf(s);
  const read = m.stage === "opening" ? -1 : m.stage === "reading" || m.stage === "closed" ? m.n : TOTAL;
  return Array.from({ length: TOTAL }, (_, i): IntakeItem => {
    const fault = faults.find((f) => f.at === i);
    const again = Boolean(m.again?.includes(i));
    const bad = fault && !again && !m.fixed?.includes(i);
    const status = again ? "reading" : i < read ? (!bad ? "read" : m.out?.includes(i) ? "out" : "failed") : i === read ? "reading" : "waiting";
    // Item 15 is a bad picture with a new one to replace it. The others are good pictures with a bad one.
    const file = `${String(i + 1).padStart(2, "0")}${i === FAULT ? (bad ? "" : "-new") : bad ? "-bad" : ""}`;
    return { id: `${s.kind}-${i}`, status, ...(pictures && { image: `/intake/${s.kind}-${file}.webp` }), ...(fault && { name: fault.name, why: fault.why, fix: label }) };
  });
}

/** The answer so far, cut to the words that have arrived. */
export function answerAt(m: Moment, s: Script): Answer {
  if (m.stage === "opening" || m.stage === "reading" || m.stage === "closed") return ["", ""];
  const [point, reason] = answerFor(m, s);
  const shown = m.stage === "answering" || m.stage === "correcting" ? m.n : Infinity;
  const first = point.split(" ");
  return [first.slice(0, shown).join(" "), reason.split(" ").slice(0, Math.max(0, shown - first.length)).join(" ")];
}
