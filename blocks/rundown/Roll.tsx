"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/** Words that roll up when they change. With `wrap` they may take a second line instead of being cut. */
export function Roll({ text, wrap, className = "" }: { text: string; wrap?: boolean; className?: string }) {
  const reduced = Boolean(useReducedMotion());
  const fit = wrap ? "line-clamp-2 [overflow-wrap:anywhere]" : "block truncate";
  return (
    <span className={`relative block min-w-0 overflow-hidden ${className}`}>
      {/* Holds the space, since the moving words are taken out of the flow. */}
      <span className={`invisible ${fit}`}>{text}</span>
      <AnimatePresence initial={false}>
        <motion.span key={text} className={`absolute inset-0 ${fit}`} initial={reduced ? { opacity: 0 } : { y: "110%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={reduced ? { opacity: 0 } : { y: "-110%", opacity: 0 }} transition={{ duration: reduced ? 0.15 : 0.45, ease: [0.2, 0.9, 0.25, 1] }}>
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
