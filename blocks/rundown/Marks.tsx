"use client";

import { motion, useReducedMotion } from "motion/react";
import { DONE } from "./styles";
import type { ChangeStatus } from "./types";

const svg = { "aria-hidden": true, viewBox: "0 0 18 18", className: "size-[18px] shrink-0", fill: "none", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** One spot on each row: a chevron while it waits for you, then what you decided. */
export function Mark({ status, open }: { status: ChangeStatus; open: boolean }) {
  const reduced = useReducedMotion();
  if (status === "kept")
    return (
      <svg {...svg} stroke={DONE}>
        <motion.path d="M3.5 9.5l4 4L14.5 5" initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: 0.1, ease: "easeOut" }} />
      </svg>
    );
  if (status === "undone")
    return (
      <motion.svg {...svg} stroke="currentColor" initial={reduced ? false : { rotate: 200 }} animate={{ rotate: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.9, 0.25, 1] }}>
        <path d="M6.5 3.5L3 7l3.5 3.5M3 7h7.5a4 4 0 0 1 0 8H7" />
      </motion.svg>
    );
  if (status === "asked")
    return (
      <svg {...svg} stroke="currentColor">
        <path d="M3 4h12v8H8l-3 3v-3H3z" />
      </svg>
    );
  return (
    <svg {...svg} stroke="currentColor" className={`${svg.className} opacity-70 transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
      <path d="M4.5 7L9 11.5 13.5 7" />
    </svg>
  );
}
