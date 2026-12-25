"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { HelperCard } from "./HelperCard";
import { clean, summary } from "./logic";
import { ASK_TEXT, FAIL_TEXT, hueAt, tokens, ui } from "./styles";
import type { Helper } from "./types";
import { joinedRadius, useSplit } from "./useSplit";

export type * from "./types";

/** Narrowest width, in px, at which helpers stand side by side. */
const ROOMY = 340;

export interface HandoffProps {
  /** The job that was split up. */
  title: string;
  helpers: Helper[];
  /** Stack helpers as rows. Left out, they stand side by side when there is room. */
  stacked?: boolean;
  /** Show the task splitting into its helpers when it appears. On by default. */
  intro?: boolean;
  fill?: "light" | "dark";
  className?: string;
}

/** One task and the helpers working on it. */
export default function Handoff({ title, helpers: given, stacked, intro = true, fill, className = "" }: HandoffProps) {
  const helpers = clean(given);
  const reduced = Boolean(useReducedMotion());
  const phase = useSplit(intro, reduced);
  const head = useRef<HTMLDivElement>(null);
  const [headHeight, setHeadHeight] = useState(0);
  const status = summary(helpers);
  const root = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      setWidth(el.clientWidth);
      setHeadHeight(head.current?.offsetHeight ?? 0);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    if (head.current) watch.observe(head.current);
    return () => watch.disconnect();
  }, []);

  // Up to three stand in one row, four make a square. Past that, or in a narrow space, rows read better.
  const beside = !stacked && (width === 0 || width >= ROOMY) && helpers.length > 1 && helpers.length <= 4;
  const columns = !beside ? 1 : helpers.length === 4 ? 2 : helpers.length;
  const toneColor = status.tone === "ask" ? ASK_TEXT : status.tone === "fail" ? FAIL_TEXT : undefined;

  return (
    <div ref={root} style={tokens(fill)} data-theme={fill} data-layout={beside ? "beside" : "stacked"} data-phase={phase} className={`relative flex w-full min-w-0 flex-col gap-2 text-(--h-ink) ${className}`}>
      {/* The task's face. It grows around the helpers, then draws back. */}
      <span aria-hidden="true" className={`absolute top-0 rounded-[22px] transition-[height,left,right] duration-[450ms] ease-in-out motion-reduce:transition-none ${ui.card}`} style={phase === "open" ? { left: -6, right: -6, height: "calc(100% + 6px)" } : { left: 0, right: 0, height: headHeight || 60 }} />
      <div ref={head} className="relative px-4 py-3">
        <p className="m-0 truncate text-sm font-semibold">{title}</p>
        <p role="status" className={`m-0 text-xs ${toneColor ? "font-medium" : ui.muted}`} style={toneColor ? { color: toneColor } : undefined}>
          {status.text}
        </p>
      </div>
      <ul
        aria-label="Helpers"
        className={`relative m-0 grid list-none p-0 transition-[gap,opacity] duration-[400ms] motion-reduce:transition-none ${phase === "apart" ? "gap-2" : "gap-0"} ${phase === "closed" ? "opacity-0" : phase === "open" ? "delay-300" : ""} ${columns === 3 ? "grid-cols-3" : columns === 2 ? "grid-cols-2" : "grid-cols-1"}`}
      >
        {helpers.map((h, i) => (
          <li key={h.id} className="min-w-0">
            <HelperCard helper={h} hue={hueAt(i)} column={beside} joined={phase === "apart" ? undefined : joinedRadius(i, helpers.length, columns)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
