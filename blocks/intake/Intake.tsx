"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { fly } from "./fly";
import { clean, line, progress, spoken, toKind, toWords } from "./logic";
import { NeedRow } from "./NeedRow";
import { Sheet } from "./Sheet";
import { Slot } from "./Slot";
import { EASE, tokens, toSize, ui } from "./styles";
import type { IntakeItem, ItemKind, Words } from "./types";

export type { IntakeItem, ItemKind, ItemStatus, Words } from "./types";

/** Sheets shown beside the slot. The count in the line covers the rest. */
const ASIDE = 3;

export interface IntakeProps {
  /** Everything the agent is taking in, in order. */
  items: IntakeItem[];
  /** What it is reading: "December bills". */
  title?: string;
  /** Picks the icon and the words. */
  kind?: ItemKind;
  /** Your own words, if the ones for `kind` don't fit. */
  words?: Partial<Words>;
  /** "image" shows each item's picture. "icon" draws a plain sheet for all of them. */
  sheets?: "image" | "icon";
  /** Width of a sheet in the slot, 16 to 40 px. */
  size?: number;
  /** The agent's answer. It sits between the line and whatever needs a person. */
  children?: ReactNode;
  /** Set to false while the answer is still being written, so nothing jumps in ahead of it. */
  ready?: boolean;
  /** Called by the button on a failed item. Set the item to "reading", then to "read" or "failed". */
  onFix?: (id: string) => void | Promise<unknown>;
  /** The file in the person's message. The first sheet leaves from there. */
  from?: RefObject<HTMLElement | null>;
  fill?: "light" | "dark";
  /** Something small for the end of the line, such as a replay button. */
  action?: ReactNode;
  className?: string;
}

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribe = (changed: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};
const useReduced = () => useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches, () => false);

/** Ids that have failed at least once. A second try is told apart from a first read by this. */
function useTried(items: IntakeItem[]): ReadonlySet<string> {
  const [tried, setTried] = useState<ReadonlySet<string>>(new Set());
  const fresh = items.filter((i) => i.status === "failed" && !tried.has(i.id));
  if (fresh.length > 0) setTried(new Set([...tried, ...fresh.map((i) => i.id)]));
  return tried;
}

/** What the agent took in, and the one thing it couldn't. */
export default function Intake({ items: given, title, kind: asked, words, sheets = "image", size: width, children, ready = true, onFix, from, fill, action, className = "" }: IntakeProps) {
  const items = clean(given);
  const kind = toKind(asked);
  const size = toSize(width);
  const images = sheets !== "icon";
  const w = toWords(kind, words);
  const reduced = useReduced();
  const tried = useTried(items);
  const p = progress(items, tried);
  const asking = p.finished && ready;
  const failed = items.filter((i) => i.status === "failed");

  const root = useRef<HTMLElement>(null);
  const mouth = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const aside = useRef(new Map<string, HTMLElement>());
  const thumbs = useRef(new Map<string, HTMLElement>());
  const last = useRef<{ asking: boolean; statuses: Map<string, string> } | null>(null);
  const keep = (map: RefObject<Map<string, HTMLElement>>, id: string) => (el: HTMLElement | null) => {
    if (el) map.current.set(id, el);
    else map.current.delete(id);
  };

  // Each change of place is shown as a move, so nothing appears out of nowhere.
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { asking, statuses: new Map(items.map((i) => [i.id, i.status])) };
    const [home, slot] = [root.current, mouth.current];
    if (!home || !slot) return;
    if (!before) {
      if (!reduced && !p.finished && from?.current) fly({ root: home, from: from.current.getBoundingClientRect(), to: slot, duration: 620 });
      return;
    }
    for (const item of items) {
      const was = before.statuses.get(item.id);
      const [spot, thumb] = [aside.current.get(item.id), thumbs.current.get(item.id)];
      if (item.status === "failed" && was !== "failed" && !asking && spot && !reduced) fly({ root: home, from: slot.getBoundingClientRect(), to: spot, refused: true });
      if (item.status === "failed" && asking && !before.asking && spot && thumb && !reduced) fly({ root: home, from: spot.getBoundingClientRect(), to: thumb });
      if (was === "failed" && item.status !== "failed" && before.asking && thumb) {
        // The row is folding away, so focus goes to the line that says what happens next.
        if (thumb.closest("[data-need]")?.contains(document.activeElement)) status.current?.focus({ preventScroll: true });
        if (!reduced) fly({ root: home, from: thumb.getBoundingClientRect(), to: slot });
      }
    }
  });

  return (
    <section ref={root} aria-label={title || w.many} data-theme={fill} data-phase={!p.finished ? "reading" : asking && failed.length > 0 ? "asking" : "finished"} style={tokens(fill)} className={`relative w-full min-w-0 text-(--i-ink) ${className}`}>
      {p.total > 0 && (
        <div className="flex min-h-11 items-center gap-2.5">
          <Slot items={items} at={p.at} next={p.next} finished={p.finished && items[p.at]?.status === "read"} kind={kind} images={images} size={size} reduced={reduced} mouth={mouth} />
          {failed.length > 0 && (
            <span aria-hidden="true" data-aside className={`flex shrink-0 gap-1 overflow-hidden transition-[width,margin] duration-300 ${EASE} ${asking ? "-ml-2.5" : ""}`} style={{ width: asking ? 0 : Math.min(failed.length, ASIDE) * (size + 4) - 4 }}>
              {failed.slice(0, ASIDE).map((item) => (
                <span key={item.id} ref={keep(aside, item.id)} className="shrink-0">
                  <Sheet image={images ? item.image : undefined} kind={kind} width={size} held />
                </span>
              ))}
            </span>
          )}
          <p aria-hidden="true" className={`m-0 min-w-0 flex-1 truncate text-sm font-medium tabular-nums ${ui.muted}`}>
            {line(items, p, w, title)}
          </p>
          {action}
        </div>
      )}
      <p ref={status} role="status" tabIndex={-1} className="sr-only">
        {spoken(items, p, w)}
      </p>
      {children && <div className="min-w-0 wrap-anywhere">{children}</div>}
      {items.map((item, n) =>
        tried.has(item.id) || item.status === "failed" ? (
          <NeedRow key={item.id} item={item} fallback={`${w.one.charAt(0).toUpperCase()}${w.one.slice(1)} ${n + 1}`} kind={kind} images={images} open={asking && item.status === "failed"} onFix={onFix} thumb={keep(thumbs, item.id)} />
        ) : null,
      )}
    </section>
  );
}
