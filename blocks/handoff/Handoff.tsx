"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { HelperCard } from "./HelperCard";
import { clean, summary } from "./logic";
import { ASK_TEXT, FAIL_TEXT, hueAt, tokens, ui } from "./styles";
import type { Helper } from "./types";

export type * from "./types";

/** Narrowest width, in px, at which helpers stand side by side. */
const ROOMY = 340;

export interface HandoffProps {
  /** The job that was split up. */
  title: string;
  helpers: Helper[];
  /** Stack helpers as rows. Left out, they stand side by side when there is room. */
  stacked?: boolean;
  fill?: "light" | "dark";
  className?: string;
}

/** One task and the helpers working on it. */
export default function Handoff({ title, helpers: given, stacked, fill, className = "" }: HandoffProps) {
  const helpers = clean(given);
  const reduced = useReducedMotion();
  const status = summary(helpers);
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  // Up to three stand in one row, four make a square. Past that, or in a narrow space, rows read better.
  const beside = !stacked && (width === 0 || width >= ROOMY) && helpers.length > 1 && helpers.length <= 4;
  const columns = !beside ? 1 : helpers.length === 4 ? 2 : helpers.length;
  const toneColor = status.tone === "ask" ? ASK_TEXT : status.tone === "fail" ? FAIL_TEXT : undefined;

  return (
    <div ref={root} style={tokens(fill)} data-theme={fill} data-layout={beside ? "beside" : "stacked"} className={`flex w-full min-w-0 flex-col gap-2 text-(--h-ink) ${className}`}>
      <div className={`rounded-[22px] px-4 py-3 ${ui.card}`}>
        <p className="m-0 truncate text-sm font-semibold">{title}</p>
        <p role="status" className={`m-0 text-xs ${toneColor ? "font-medium" : ui.muted}`} style={toneColor ? { color: toneColor } : undefined}>
          {status.text}
        </p>
      </div>
      <ul aria-label="Helpers" className={`m-0 grid list-none gap-2 p-0 ${columns === 3 ? "grid-cols-3" : columns === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
        {helpers.map((h, i) => (
          <motion.li key={h.id} className="min-w-0" initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <HelperCard helper={h} hue={hueAt(i)} column={beside} />
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
