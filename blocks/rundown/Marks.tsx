"use client";

import { motion, useReducedMotion } from "motion/react";
import { DONE } from "./styles";
import type { ChangeStatus } from "./types";

export type MarkKind = ChangeStatus | "running" | "step" | "finished";

const DISC = "relative grid size-5 shrink-0 place-items-center rounded-full";
const line = { "aria-hidden": true, viewBox: "0 0 18 18", className: "size-3.5", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Tick({ draw }: { draw: boolean }) {
  return (
    <svg {...line}>
      <motion.path d="M3.5 9.5l4 4L14.5 5" initial={draw ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.05, ease: "easeOut" }} />
    </svg>
  );
}

/** One disc per row: a spinner while it runs, dashed while it waits for you, then what you decided. */
export function Mark({ kind }: { kind: MarkKind }) {
  const reduced = Boolean(useReducedMotion());
  if (kind === "running")
    return (
      <span className={DISC}>
        <span className="size-4 animate-spin rounded-full border-2 border-(--r-line) border-t-(--r-ink) [animation-duration:0.9s] motion-reduce:animate-none" />
      </span>
    );
  if (kind === "review") return <span data-mark="waiting" className={`${DISC} border-[1.5px] border-dashed border-current/55 bg-(--r-card)`} />;
  if (kind === "finished")
    return (
      <span className={`${DISC} text-white`} style={{ background: DONE }}>
        <Tick draw={!reduced} />
      </span>
    );
  return (
    <span className={`${DISC} bg-(--r-soft)`} style={kind === "kept" ? { color: DONE } : undefined}>
      {kind === "undone" ? (
        <motion.svg {...line} initial={reduced ? false : { rotate: 200 }} animate={{ rotate: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.9, 0.25, 1] }}>
          <path d="M6.5 3.5L3 7l3.5 3.5M3 7h7.5a4 4 0 0 1 0 8H7" />
        </motion.svg>
      ) : kind === "asked" ? (
        <svg {...line}>
          <path d="M3 4h12v8H8l-3 3v-3H3z" />
        </svg>
      ) : (
        <Tick draw={!reduced} />
      )}
    </span>
  );
}

/** Opens the top line, as in AI running status. Dropped when space is short, so the words fit. */
export const Sparkles = () => (
  <svg {...line} strokeWidth={1.6} className="mr-2 hidden size-4 shrink-0 @[380px]:block">
    <path d="M8 3.5l1.3 3.7L13 8.5 9.3 9.8 8 13.5 6.7 9.8 3 8.5l3.7-1.3zM14 2v3M12.5 3.5h3M14 13v2.5M12.8 14.2h2.4" />
  </svg>
);
