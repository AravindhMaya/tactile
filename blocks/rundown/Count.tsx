"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/** A number, or "all", that rolls up when it changes. */
export function Count({ value }: { value: string }) {
  const reduced = useReducedMotion();
  if (reduced) return <span className="tabular-nums">{value}</span>;
  return (
    <span className="relative inline-flex h-[1lh] overflow-hidden tabular-nums">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={value} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: 0.4, ease: [0.2, 0.9, 0.25, 1] }}>
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
