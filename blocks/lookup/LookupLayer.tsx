"use client";

import { useEffect, useMemo, useRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { AskPill } from "./Controls";
import { Notes } from "./Notes";
import type { Layout } from "./SideWindow";
import { tokens, type Fill } from "./data";
import { demoReply, type OnAsk } from "./reply";
import type { Anchor } from "./text";
import { HIGHLIGHT_CSS, selectContents, useContentVersion, useHighlights, useSelection, type Picked } from "./useSelection";
import { useThreads, type SideThread, type Threads } from "./useThreads";

export type { Anchor } from "./text";
export type { AskContext, OnAsk } from "./reply";
export type { SideThread } from "./useThreads";

interface ViewProps {
  /** Your chat. Give each answer's element `data-message-id`. */
  children: ReactNode;
  fill?: Fill;
  /** Called when the reader asks about a selected excerpt. */
  onPick?: (anchor: Anchor) => void;
  /** Floating card or bottom sheet. "auto" picks by viewport width. */
  layout?: Layout;
  /** Leave out the quick chips, for short panels. */
  compact?: boolean;
  className?: string;
}

export interface LookupLayerProps extends ViewProps {
  /** Answers a side question. Without it, a demo reply streams. */
  onAsk?: OnAsk;
  /** Demo reply speed in words per second. */
  speed?: number;
  /** Saved notes to restore. Read once, on mount. */
  initialThreads?: SideThread[];
  /** Every change to the notes, including each streamed chunk. Save them here. */
  onThreadsChange?: (threads: SideThread[]) => void;
}

/** Enter on a focused element inside an answer selects it; Enter again reaches Ask. */
function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
  const el = e.target as HTMLElement;
  if (e.key !== "Enter" || !el.closest("[data-message-id]") || el.closest("a,button,input,textarea")) return;
  e.preventDefault();
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed && el.contains(selection.anchorNode)) e.currentTarget.querySelector<HTMLButtonElement>("[data-lookup-pill] button")?.focus();
  else selectContents(el);
}

/** The layer itself, for callers that own the thread state. */
export function LayerView({ rootRef, threads, demoPick = null, sweep, children, fill, onPick, layout = "auto", compact = false, className = "" }: ViewProps & { rootRef: RefObject<HTMLDivElement | null>; threads: Threads; demoPick?: Picked | null; sweep?: Anchor }) {
  const { picked, clear } = useSelection(rootRef);
  const version = useContentVersion(rootRef);
  const anchors = useMemo(() => {
    const extra = demoPick?.anchor ?? sweep;
    return extra ? [...threads.anchors, extra] : threads.anchors;
  }, [threads.anchors, demoPick, sweep]);
  useHighlights(rootRef, anchors, version);

  const ask = ({ anchor }: Picked) => {
    const message = rootRef.current?.querySelector(`[data-message-id="${CSS.escape(anchor.messageId)}"]`);
    threads.start(anchor, message?.textContent ?? "");
    onPick?.(anchor);
    clear();
  };

  return (
    <div ref={rootRef} data-lookup data-theme={fill} style={tokens(fill)} onKeyDown={onKeyDown} className={`@container relative ${className}`}>
      <style>{HIGHLIGHT_CSS}</style>
      {children}
      {/* No box of its own: only gives the overlays their text colour. */}
      <div className="contents text-(--s-ink)">
        <Notes rootRef={rootRef} threads={threads} layout={layout} compact={compact} version={version} />
        <AskPill picked={picked ?? demoPick} onAsk={ask} />
      </div>
    </div>
  );
}

/** Wrap your chat's scroll area to let readers ask about any words in an answer. */
export default function LookupLayer({ onAsk, speed = 14, initialThreads, onThreadsChange, ...view }: LookupLayerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const threads = useThreads(onAsk ?? demoReply(speed), initialThreads);
  const changed = useRef(onThreadsChange);
  const first = useRef(threads.threads);
  useEffect(() => {
    changed.current = onThreadsChange;
  });
  useEffect(() => {
    if (threads.threads !== first.current) changed.current?.(threads.threads);
    first.current = [];
  }, [threads.threads]);
  return <LayerView rootRef={rootRef} threads={threads} {...view} />;
}
