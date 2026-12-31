"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { fly } from "./fly";
import { clean, line, progress, spoken, toKind, toWords } from "./logic";
import { Needs } from "./Needs";
import { Sheet } from "./Sheet";
import { Slot } from "./Slot";
import { EASE, tokens, toSize, ui } from "./styles";
import type { IntakeItem, ItemKind, Words } from "./types";

export type { IntakeItem, ItemKind, ItemStatus, Words } from "./types";

/** Sheets shown beside the slot. The count in the line covers the rest. */
const ASIDE = 3;
const CLOSED = "Closed. Nothing was used.";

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
  /** Called by the button for several failed items at once. Without it there is no such button. */
  onFixAll?: (ids: string[]) => void | Promise<unknown>;
  /** Called by "Leave out". Set these items to "out". Without it there is no such button. */
  onLeaveOut?: (ids: string[]) => void;
  /** Called by "Undo", with everything that was left out. Set these items back to "failed". */
  onUndo?: (ids: string[]) => void;
  /** Called by the × that shows while it reads. Stop the work, drop what was read, and set `closed`. */
  onClose?: () => void;
  /** The person ended it. The answer is not shown. */
  closed?: boolean;
  /** Called by "Start again" once it is closed. */
  onRestart?: () => void;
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
function useTried(items: IntakeItem[], closed: boolean): ReadonlySet<string> {
  const [tried, setTried] = useState<ReadonlySet<string>>(new Set());
  const fresh = closed ? [] : items.filter((i) => i.status === "failed" && !tried.has(i.id));
  // After it is closed, starting again is a first read.
  if (closed && tried.size > 0) setTried(new Set());
  if (fresh.length > 0) setTried(new Set([...tried, ...fresh.map((i) => i.id)]));
  return tried;
}

/** What the agent took in, and the one thing it couldn't. */
export default function Intake({ items: given, title, kind: asked, words, sheets = "image", size: width, children, ready = true, onFix, onFixAll, onLeaveOut, onUndo, onClose, closed = false, onRestart, from, fill, action, className = "" }: IntakeProps) {
  const items = clean(given);
  const kind = toKind(asked);
  const size = toSize(width);
  const images = sheets !== "icon";
  const w = toWords(kind, words);
  const reduced = useReduced();
  const tried = useTried(items, closed);
  const p = progress(items, tried);
  const asking = p.finished && ready && !closed;
  const failed = items.filter((i) => i.status === "failed");
  const out = items.filter((i) => i.status === "out").map((i) => i.id);
  const reading = !p.finished && !closed;

  const needs = items.flatMap((item, n) => (tried.has(item.id) || item.status === "failed" ? [{ item, name: item.name || `${w.one.charAt(0).toUpperCase()}${w.one.slice(1)} ${n + 1}` }] : []));

  const root = useRef<HTMLElement>(null);
  const mouth = useRef<HTMLSpanElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const aside = useRef(new Map<string, HTMLElement>());
  const last = useRef<{ asking: boolean; closed: boolean; statuses: Map<string, string> } | null>(null);
  const keep = (id: string) => (el: HTMLElement | null) => {
    if (el) aside.current.set(id, el);
    else aside.current.delete(id);
  };
  // The pressed button is about to go, so focus moves to the line that says what happened.
  const say = (then: () => void) => () => {
    status.current?.focus({ preventScroll: true });
    then();
  };

  // Each change of place is shown as a move, so nothing appears out of nowhere.
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { asking, closed, statuses: new Map(items.map((i) => [i.id, i.status])) };
    const [home, slot] = [root.current, mouth.current];
    if (!home || !slot) return;
    // A button that has just folded away can't keep focus. The next one in the card takes it, or else the line.
    if (home.contains(document.activeElement) && document.activeElement?.closest("[inert]")) {
      const next = [...home.querySelectorAll<HTMLElement>("[data-need] button:enabled")].find((el) => !el.closest("[inert]"));
      (next ?? status.current)?.focus({ preventScroll: true });
    }
    if (reduced || closed) return;
    if (!before || before.closed) {
      if (!p.finished && from?.current) fly({ root: home, from: from.current.getBoundingClientRect(), to: slot, duration: 620 });
      return;
    }
    const places = (id: string) => [...home.querySelectorAll<HTMLElement>("[data-thumb]")].filter((el) => el.dataset.thumb === id);
    for (const item of items) {
      const was = before.statuses.get(item.id);
      const spot = aside.current.get(item.id);
      if (item.status === "failed" && was !== "failed" && !asking && spot) fly({ root: home, from: slot.getBoundingClientRect(), to: spot, refused: true });
      if (item.status === "failed" && asking && !before.asking && spot) {
        const thumb = places(item.id).find((el) => !el.closest("[inert]"));
        if (thumb) fly({ root: home, from: spot.getBoundingClientRect(), to: thumb });
      }
      if (was === "failed" && before.asking && (item.status === "reading" || item.status === "read")) {
        // It has only begun to fold, so it is still where the person last saw it.
        const thumb = places(item.id).find((el) => (el.closest("[data-fold]")?.clientHeight ?? 0) > 4);
        if (thumb) fly({ root: home, from: thumb.getBoundingClientRect(), to: slot });
      }
    }
  });

  return (
    <section ref={root} aria-label={title || w.many} data-theme={fill} data-phase={closed ? "closed" : !p.finished ? "reading" : asking && failed.length > 0 ? "asking" : "finished"} style={tokens(fill)} className={`@container relative w-full min-w-0 text-(--i-ink) ${className}`}>
      {p.total > 0 && (
        <div className="flex min-h-11 items-center gap-2.5">
          <Slot items={items} at={p.at} next={p.next} finished={p.finished && !closed && items[p.at]?.status === "read"} kind={kind} images={images} size={size} reduced={reduced} closed={closed} mouth={mouth} />
          {failed.length > 0 && (
            <span aria-hidden="true" data-aside className={`flex shrink-0 gap-1 overflow-hidden transition-[width,margin] duration-300 ${EASE} ${asking || closed ? "-ml-2.5" : ""}`} style={{ width: asking || closed ? 0 : Math.min(failed.length, ASIDE) * (size + 4) - 4 }}>
              {failed.slice(0, ASIDE).map((item) => (
                <span key={item.id} ref={keep(item.id)} className="shrink-0">
                  <Sheet image={images ? item.image : undefined} kind={kind} width={size} held />
                </span>
              ))}
            </span>
          )}
          <p aria-hidden="true" className={`m-0 min-w-0 flex-1 text-sm font-medium tabular-nums ${out.length > 0 ? "line-clamp-2 leading-snug" : "truncate"} ${ui.muted}`}>
            {closed ? CLOSED : line(items, p, w, title)}
          </p>
          {reading && onClose && (
            <button type="button" aria-label="Close and end this" onClick={say(onClose)} className={ui.close}>
              <svg aria-hidden="true" viewBox="0 0 18 18" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" />
              </svg>
            </button>
          )}
          {closed && onRestart && (
            <button type="button" onClick={say(onRestart)} className={ui.quiet}>
              Start again
            </button>
          )}
          {asking && out.length > 0 && onUndo && (
            <button type="button" aria-label="Undo leaving out" onClick={say(() => onUndo(out))} className={ui.quiet}>
              Undo
            </button>
          )}
          {!(reading && onClose) && !closed && action}
        </div>
      )}
      <p ref={status} role="status" tabIndex={-1} className="sr-only">
        {closed ? CLOSED : spoken(items, p, w)}
      </p>
      {children && !closed && <div className="min-w-0 wrap-anywhere">{children}</div>}
      {needs.length > 0 && !closed && <Needs items={needs} kind={kind} words={w} images={images} open={asking} onFix={onFix} onFixAll={onFixAll} onLeaveOut={onLeaveOut} />}
    </section>
  );
}
