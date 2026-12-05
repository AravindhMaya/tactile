"use client";

import { useEffect, useRef, useState } from "react";
import { Composer, Thread } from "./Chat";
import { AskPill, Views, type LookupView } from "./Controls";
import { Notes } from "./Notes";
import type { Layout } from "./SideWindow";
import { DEMO_MESSAGES, type LookupMessage, tokens, type Fill } from "./data";
import { demoReply, type OnAsk } from "./reply";
import { type Anchor, seedThread } from "./text";
import { HIGHLIGHT_CSS, useHighlights, useSelection, type Picked } from "./useSelection";
import { useThreads } from "./useThreads";

export type { Anchor } from "./text";
export type { LookupMessage } from "./data";
export type { AskContext, OnAsk } from "./reply";

export interface LookupProps {
  messages?: ReadonlyArray<LookupMessage>;
  fill?: Fill;
  /** Called when the reader sends a message in the main chat. */
  onSend?: (text: string) => void;
  /** Called when the reader asks about a selected excerpt. */
  onPick?: (anchor: Anchor) => void;
  /** Answers a side question. Without it, a demo reply streams. */
  onAsk?: OnAsk;
  /** Demo reply speed in words per second. */
  speed?: number;
  /** Start state. "open" and "minimized" add a sample note on `demoQuote`. */
  view?: LookupView;
  demoQuote?: string;
  /** Floating card or bottom sheet. "auto" picks by viewport width. */
  layout?: Layout;
  /** Show the state switch under the chat. */
  showViews?: boolean;
  /** Be the whole chat screen: fill the parent's height, with no card. */
  screen?: boolean;
  /** Shorter, for tiles and small panels. */
  compact?: boolean;
  className?: string;
}

export default function Lookup({ messages = DEMO_MESSAGES, fill, onSend, onPick, onAsk, speed = 14, view = "select", demoQuote = "optimistic updates", layout = "auto", showViews, screen = false, compact = false, className = "" }: LookupProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [sent, setSent] = useState<LookupMessage[]>([]);

  const threads = useThreads(onAsk ?? demoReply(speed));
  const { picked, clear } = useSelection(rootRef);
  useHighlights(rootRef, threads.anchors, `${messages.map((m) => m.text).join()}${sent.length}`);

  const show = (next: LookupView) => threads.load(next === "select" ? null : seedThread(messages, demoQuote), next === "open");
  // A tile has no switch, so it always shows the side window.
  useEffect(() => show(compact && view === "select" ? "open" : view), [view, compact]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = (text: string) => {
    setSent((s) => [...s, { id: `sent-${s.length}`, role: "user", text }]);
    onSend?.(text);
  };
  const ask = ({ anchor }: Picked) => {
    threads.start(anchor, messages.find((m) => m.id === anchor.messageId)?.text ?? "");
    onPick?.(anchor);
    clear();
  };

  const frame = screen ? "h-full min-h-0" : `rounded-[28px] border border-(--s-line) ${compact ? "h-[470px]" : "h-[520px]"}`;
  return (
    <div data-theme={fill} style={tokens(fill)} className={`flex w-full min-w-0 flex-col self-stretch text-(--s-ink) ${screen ? "h-full" : ""} ${className}`}>
      <div ref={rootRef} data-lookup className={`@container relative flex w-full flex-col overflow-hidden bg-(--s-card) text-[15px] leading-[1.65] ${frame} ${screen || compact ? "" : "my-auto"}`}>
        <style>{HIGHLIGHT_CSS}</style>
        <Thread messages={[...messages, ...sent]} />
        {!compact && <Composer onSend={send} />}
        <Notes rootRef={rootRef} threads={threads} layout={layout} compact={compact} />
        <AskPill picked={picked} onAsk={ask} />
      </div>
      {(showViews ?? !(compact || screen)) && <Views view={threads.open ? "open" : threads.threads.length ? "minimized" : "select"} onView={show} />}
    </div>
  );
}
