"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HelperCard } from "./HelperCard";
import { HelperPanel, type HelperActions } from "./HelperPanel";
import { clean, settled, summary } from "./logic";
import { ASK, FAIL, HUES, tokens, ui } from "./styles";
import type { Helper } from "./types";

export type * from "./types";

/** Narrowest width, in px, at which helpers stand side by side. */
const ROOMY = 340;

export interface HandoffProps extends HelperActions {
  /** The job that was split up. */
  title: string;
  helpers: Helper[];
  /** Adds a button to bring in one more helper. */
  onAdd?: () => void;
  addLabel?: string;
  /** Which helper is open. Leave it out and Handoff keeps track itself. */
  openId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Stack helpers as rows. Left out, they stand side by side when there is room. */
  stacked?: boolean;
  fill?: "light" | "dark";
  className?: string;
}

/** One task splitting into helpers that work side by side, then folding back into one. */
export default function Handoff({ title, helpers: given, onAdd, addLabel = "Add helper", openId, onOpenChange, stacked, fill, className = "", ...actions }: HandoffProps) {
  const helpers = clean(given);
  const reduced = useReducedMotion();
  const id = useId();
  const [mine, setMine] = useState<string | null>(null);
  const [reopened, setReopened] = useState(false);
  const open = openId !== undefined ? openId : mine;
  const done = settled(helpers);
  const folded = done && !reopened;
  const status = summary(helpers);
  const current = helpers.find((h) => h.id === open);

  const root = useRef<HTMLDivElement>(null);
  const [roomy, setRoomy] = useState(true);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => setRoomy(el.clientWidth === 0 || el.clientWidth >= ROOMY);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const toggle = (next: string) => {
    const value = next === open ? null : next;
    setMine(value);
    onOpenChange?.(value);
  };

  // Up to three stand in one row, four make a square. Past that, or in a narrow space, rows read better.
  const beside = !stacked && roomy && helpers.length > 1 && helpers.length <= 4;
  const columns = !beside ? 1 : helpers.length === 4 ? 2 : helpers.length;
  const panel = current && <HelperPanel key={current.id} id={`${id}-panel`} helper={current} {...actions} />;
  const toneColor = status.tone === "ask" ? ASK : status.tone === "fail" ? FAIL : undefined;

  return (
    <div ref={root} style={tokens(fill)} data-theme={fill} data-layout={beside ? "beside" : "stacked"} className={`@container flex w-full min-w-0 flex-col gap-2 text-(--h-ink) ${className}`}>
      <div className={`relative z-10 rounded-[22px] px-4 py-3 ${ui.card}`}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-sm font-medium">{title}</p>
            <p role="status" className={`m-0 text-xs ${toneColor ? "" : ui.muted}`} style={toneColor ? { color: toneColor } : undefined}>
              {status.text}
            </p>
          </div>
          {done && (
            <button type="button" aria-expanded={!folded} onClick={() => setReopened((v) => !v)} className={`${ui.soft} h-9`}>
              {folded ? "Show helpers" : "Hide"}
            </button>
          )}
        </div>
        {folded && (
          <ul className="m-0 mt-2 flex list-none flex-wrap gap-1.5 p-0">
            {helpers.map((h, i) => (
              <motion.li key={h.id} initial={reduced ? false : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 30, delay: 0.1 + i * 0.07 }} className="flex max-w-full items-center gap-1.5 rounded-full bg-(--h-soft) px-3 py-1 text-xs">
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: h.status === "done" ? HUES[i % HUES.length] : "var(--h-line)" }} />
                <span className="truncate">{h.name}: {h.status === "done" ? h.result || "done" : "stopped"}</span>
              </motion.li>
            ))}
          </ul>
        )}
      </div>

      <AnimatePresence initial={!reduced}>
        {!folded && helpers.length > 0 && (
          <motion.ul key="helpers" aria-label="Helpers" className={`m-0 grid list-none gap-2 p-0 ${columns === 3 ? "grid-cols-3" : columns === 2 ? "grid-cols-2" : "grid-cols-1"}`} exit={reduced ? undefined : { opacity: 0, y: -28, scale: 0.92 }} transition={{ duration: 0.28, ease: [0.4, 0, 1, 1] }}>
            {helpers.map((h, i) => {
              // Each card starts where the middle of the row is, tucked under the task, and moves out to its place.
              const from = beside ? `${((columns - 1) / 2 - (i % columns)) * 100}%` : "0%";
              return (
                <motion.li key={h.id} className="min-w-0" initial={reduced ? false : { opacity: 0, x: from, y: -48, scale: 0.86 }} animate={{ opacity: 1, x: "0%", y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 28, delay: i * 0.06 }}>
                  <HelperCard helper={h} hue={HUES[i % HUES.length]!} open={h.id === open} column={beside} panelId={`${id}-panel`} onToggle={() => toggle(h.id)} />
                  {!beside && h.id === open && <div className="mt-2">{panel}</div>}
                </motion.li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>

      {/* Side by side, the details sit under the whole row. */}
      {!folded && beside && panel}

      {onAdd && !done && (
        <button type="button" onClick={onAdd} className={`${ui.soft} self-start`}>
          + {addLabel}
        </button>
      )}
    </div>
  );
}
