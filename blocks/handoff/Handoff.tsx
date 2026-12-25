"use client";

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AddHelper } from "./AddHelper";
import { HelperCard, shade } from "./HelperCard";
import { HelperPanel, type HelperActions } from "./HelperPanel";
import { Links } from "./Links";
import { CROWD, attention, clean, isOver, links, settled, summary } from "./logic";
import { SPLIT_SECONDS, Split } from "./Split";
import { ASK_TEXT, FAIL_TEXT, edge, hueAt, tokens, ui, wash } from "./styles";
import type { Candidate, Helper } from "./types";

export type * from "./types";

/** Narrowest width, in px, at which helpers stand side by side. */
const ROOMY = 340;

export interface HandoffProps extends HelperActions {
  /** The job that was split up. */
  title: string;
  helpers: Helper[];
  /** Who else can be brought in. With `onAdd`, shows the "+ Add" button. */
  available?: Candidate[];
  onAdd?: (candidate: Candidate, task: string) => void;
  /** Which helper is open. Leave it out and Handoff keeps track itself. */
  openId?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Open a helper by itself when it asks a question or fails. On by default. */
  autoOpen?: boolean;
  /** Stack helpers as rows. Left out, they stand side by side when there is room. */
  stacked?: boolean;
  fill?: "light" | "dark";
  className?: string;
}

/** One task splitting into helpers that work side by side, then folding back into one. */
export default function Handoff({ title, helpers: given, available = [], onAdd, openId, onOpenChange, autoOpen = true, stacked, fill, className = "", ...actions }: HandoffProps) {
  const helpers = clean(given);
  const reduced = Boolean(useReducedMotion());
  const id = useId();
  const [reopened, setReopened] = useState(false);
  const [everyone, setEveryone] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const done = settled(helpers);
  const folded = done && !reopened;
  const status = summary(helpers);

  // A new question or failure opens itself. A choice the person makes holds until the next one.
  const urgent = autoOpen ? attention(helpers) : undefined;
  const cause = urgent ? `${urgent.id}:${urgent.status}` : "";
  const [pick, setPick] = useState<{ id: string | null; cause: string }>({ id: null, cause: "" });
  const chosen = urgent && pick.cause !== cause ? urgent.id : pick.id;
  const writing = helpers.some((h) => h.id === draft) ? draft : null;
  const open = openId !== undefined ? openId : (writing ?? chosen);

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
  const roomy = width === 0 || width >= ROOMY;
  const beside = !stacked && roomy && helpers.length > 1 && helpers.length <= 4;
  const columns = !beside ? 1 : helpers.length === 4 ? 2 : helpers.length;

  // The split plays once, when the helpers first appear side by side.
  const [splitting, setSplitting] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setSplitting(false), SPLIT_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, []);
  const gooey = splitting && !reduced && !folded && beside && helpers.length <= 3;

  const crowded = helpers.length >= CROWD;
  const shown = helpers.map((h, i) => ({ h, i })).filter(({ h }) => !crowded || everyone || !isOver(h) || h.id === open);
  const hidden = helpers.length - shown.length;
  const colour = (h: Helper, i: number) => shade(h, hueAt(i));
  const joined = links(helpers);
  const toneColor = status.tone === "ask" ? ASK_TEXT : status.tone === "fail" ? FAIL_TEXT : undefined;

  const toggle = (next: string) => {
    const value = next === open ? null : next;
    setDraft(null);
    setPick({ id: value, cause });
    onOpenChange?.(value);
  };

  return (
    <div ref={root} style={tokens(fill)} data-theme={fill} data-layout={beside ? "beside" : "stacked"} className={`@container relative flex w-full min-w-0 flex-col gap-2 text-(--h-ink) ${className}`}>
      <div className="relative z-10">
        <div className={`relative z-10 rounded-[22px] px-4 py-3 ${ui.card}`}>
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="m-0 truncate text-sm font-semibold">{title}</p>
              <p role="status" className={`m-0 text-xs ${toneColor ? "font-medium" : ui.muted}`} style={toneColor ? { color: toneColor } : undefined}>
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
            <ul aria-label="Results" className="m-0 mt-2 flex list-none flex-wrap gap-1.5 p-0">
              {helpers.map((h, i) => (
                // Each result lands from the side its card was on.
                <motion.li key={h.id} initial={reduced ? false : { opacity: 0, x: (i - (helpers.length - 1) / 2) * 50, y: 64, scale: 1.15 }} animate={{ opacity: 1, x: 0, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.12 + i * 0.09 }} className="flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1 text-xs" style={{ background: wash(colour(h, i)), borderColor: edge(colour(h, i)) }}>
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ background: colour(h, i) }} />
                  <span className="truncate">{h.name}: {h.status === "done" ? h.result || "done" : "stopped"}</span>
                </motion.li>
              ))}
            </ul>
          )}
        </div>
        {gooey && width > 0 && <Split width={width} colours={helpers.map((h, i) => colour(h, i))} />}
      </div>

      {/* popLayout takes the leaving cards out of the flow, so folding never makes the block taller. */}
      <AnimatePresence initial={!reduced} mode="popLayout">
        {!folded && helpers.length > 0 && (
          <motion.ul key="helpers" aria-label="Helpers" className={`m-0 grid list-none gap-2 p-0 ${columns === 3 ? "grid-cols-3" : columns === 2 ? "grid-cols-2" : "grid-cols-1"}`} exit={reduced ? undefined : { opacity: 0, y: -40, scale: 0.7 }} transition={{ duration: 0.18, ease: [0.4, 0, 1, 1] }}>
            {shown.map(({ h, i }, n) => {
              // The details and the handover lines go after the last card of a row.
              const rowStart = n - (n % columns);
              const row = shown.slice(rowStart, rowStart + columns);
              const rowEnds = n === rowStart + row.length - 1;
              const inRow = beside ? joined.filter((l) => row.some((c) => c.i === l.from) && row.some((c) => c.i === l.to)) : [];
              const current = rowEnds ? row.find((c) => c.h.id === open) : undefined;
              return (
                <Fragment key={h.id}>
                  <motion.li className="min-w-0" initial={reduced ? false : { opacity: 0, y: gooey ? 0 : -16 }} animate={{ opacity: 1, y: 0 }} transition={gooey ? { delay: SPLIT_SECONDS - 0.2, duration: 0.2 } : { type: "spring", stiffness: 300, damping: 28 }}>
                    <HelperCard helper={h} hue={hueAt(i)} open={h.id === open} column={beside} panelId={`${id}-panel`} onToggle={() => toggle(h.id)} />
                  </motion.li>
                  {rowEnds && inRow.length > 0 && (
                    <li className="col-span-full -my-2 min-w-0">
                      <Links links={inRow} columns={columns} names={helpers.map((o) => o.name)} colours={helpers.map((_, k) => hueAt(k))} reduced={reduced} />
                    </li>
                  )}
                  {current && (
                    <motion.li key={`panel-${current.h.id}`} className="col-span-full mt-1.5 min-w-0" initial={reduced ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
                      <HelperPanel id={`${id}-panel`} helper={current.h} colour={colour(current.h, current.i)} notch={(((current.i % columns) + 0.5) / columns) * 100} onDraft={(on) => setDraft(on ? current.h.id : null)} {...actions} />
                    </motion.li>
                  )}
                </Fragment>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>

      {!folded && crowded && (hidden > 0 || everyone) && (
        <button type="button" aria-expanded={everyone} onClick={() => setEveryone((v) => !v)} className={`${ui.soft} self-start`}>
          {everyone ? "Show less" : `${hidden} finished`}
        </button>
      )}

      {onAdd && !done && available.length > 0 && <AddHelper available={available} next={helpers.length} onAdd={onAdd} />}
    </div>
  );
}
