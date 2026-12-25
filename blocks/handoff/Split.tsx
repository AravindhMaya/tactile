"use client";

import { useId } from "react";
import { motion } from "motion/react";

/** How long the split takes, in seconds. The real cards take over as it ends. */
export const SPLIT_SECONDS = 1.15;

/**
 * The task dividing like a cell: drops of colour pull away from the task card, stretch a neck
 * and pinch off into place. A blur and a hard alpha cut make neighbouring shapes merge.
 */
export function Split({ width, colours }: { width: number; colours: string[] }) {
  const goo = `goo${useId().replace(/:/g, "")}`;
  const gap = 8;
  const card = (width - gap * (colours.length - 1)) / colours.length;
  const seed = Math.min(card, 56);
  const at = (i: number) => i * (card + gap);

  return (
    <motion.svg aria-hidden="true" data-split className="pointer-events-none absolute top-full left-0 overflow-visible" width={width} height={110} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ delay: SPLIT_SECONDS - 0.15, duration: 0.15 }}>
      <filter id={goo} x="-20%" y="-80%" width="140%" height="260%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="11" />
        <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -11" />
      </filter>
      <g filter={`url(#${goo})`}>
        <rect x={16} y={-34} width={Math.max(0, width - 32)} height={42} rx={21} style={{ fill: "color-mix(in srgb, var(--h-ink) 22%, var(--h-card))" }} />
        {colours.map((colour, i) => (
          <motion.rect
            key={i}
            rx={18}
            style={{ fill: `color-mix(in srgb, ${colour} 55%, var(--h-card))` }}
            initial={{ x: (width - seed) / 2, y: -34, width: seed, height: 30 }}
            animate={{ x: [(width - seed) / 2, at(i) + (card - seed) / 2, at(i)], y: [-28, 14, 8], width: [seed, seed, card], height: [30, 46, 92] }}
            transition={{ duration: SPLIT_SECONDS - 0.1, times: [0, 0.62, 1], ease: "easeInOut" }}
          />
        ))}
      </g>
    </motion.svg>
  );
}
