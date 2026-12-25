"use client";

import { motion, useReducedMotion } from "motion/react";
import { DONE, FAIL } from "./styles";

/** A mark whose strokes draw themselves in, one after the other. */
function Drawn({ strokes, colour }: { strokes: string[]; colour: string }) {
  const reduced = useReducedMotion();
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2.5 shrink-0" fill="none" stroke={colour} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {strokes.map((d, i) => {
        const delay = 0.15 + i * 0.18;
        return <motion.path key={d} d={d} initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.22, delay, ease: "easeOut", opacity: { duration: 0.01, delay } }} />;
      })}
    </svg>
  );
}

// Shapes as well as colours, so done and failed read without telling red from green.
export const Cross = () => <Drawn colour={FAIL} strokes={["M1.5 1.5l7 7", "M8.5 1.5l-7 7"]} />;
export const Check = () => <Drawn colour={DONE} strokes={["M1 5.5l2.8 2.8L9 2"]} />;
