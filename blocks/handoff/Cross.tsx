"use client";

import { motion, useReducedMotion } from "motion/react";
import { FAIL } from "./styles";

/**
 * Marks a failed helper. A shape as well as a colour, so it reads without telling red apart.
 * It draws itself in, one stroke then the other.
 */
export function Cross() {
  const reduced = useReducedMotion();
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" className="size-2.5 shrink-0" fill="none" stroke={FAIL} strokeWidth="2.2" strokeLinecap="round">
      {["M1.5 1.5l7 7", "M8.5 1.5l-7 7"].map((d, i) => (
        <motion.path key={d} d={d} initial={reduced ? false : { pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ duration: 0.22, delay: 0.15 + i * 0.18, ease: "easeOut", opacity: { duration: 0.01, delay: 0.15 + i * 0.18 } }} />
      ))}
    </svg>
  );
}
