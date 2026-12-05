"use client";

import { useEffect, useRef, useState } from "react";
import { Composer, Thread } from "./Chat";
import { Views, type LookupView } from "./Controls";
import { LayerView } from "./LookupLayer";
import type { Layout } from "./SideWindow";
import { DEMO_MESSAGES, type LookupMessage, tokens, type Fill } from "./data";
import { demoReply, type OnAsk } from "./reply";
import { type Anchor, seedThread } from "./text";
import { useDemoLoop } from "./useDemoLoop";
import { useStartHint } from "./useStartHint";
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
  /** Play the whole flow on a loop until the reader steps in. On by default in compact tiles. */
  autoplay?: boolean;
  /** Show a sample pick and a line of help, for first-time readers. */
  showHint?: boolean;
  className?: string;
}

export default function Lookup({ messages = DEMO_MESSAGES, fill, onSend, onPick, onAsk, speed = 14, view = "select", demoQuote = "optimistic updates", layout = "auto", showViews, screen = false, compact = false, autoplay = compact, showHint = false, className = "" }: LookupProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [sent, setSent] = useState<LookupMessage[]>([]);

  const threads = useThreads(onAsk ?? demoReply(speed));

  const show = (next: LookupView) => threads.load(next === "select" ? null : seedThread(messages, demoQuote), next === "open");
  // A tile has no switch, so without motion it still shows the side window.
  useEffect(() => show(compact && view === "select" ? "open" : view), [view, compact]); // eslint-disable-line react-hooks/exhaustive-deps
  // After the effect above, so the loop starts from an empty chat.
  const demoPick = useDemoLoop(autoplay && view === "select", rootRef, threads, messages, demoQuote);
  const startPick = useStartHint(showHint && view === "select" && !autoplay, rootRef, threads.threads.length > 0, messages, demoQuote);

  const send = (text: string) => {
    setSent((s) => [...s, { id: `sent-${s.length}`, role: "user", text }]);
    onSend?.(text);
  };
  const frame = screen ? "h-full min-h-0" : `rounded-[28px] border border-(--s-line) ${compact ? "h-[470px]" : "h-[520px]"}`;
  return (
    <div data-theme={fill} style={tokens(fill)} className={`flex w-full min-w-0 flex-col self-stretch text-(--s-ink) ${screen ? "h-full" : ""} ${className}`}>
      <LayerView rootRef={rootRef} threads={threads} demoPick={demoPick ?? startPick} onPick={onPick} layout={layout} compact={compact} className={`flex w-full flex-col overflow-hidden bg-(--s-card) text-[15px] leading-[1.65] ${frame} ${screen || compact ? "" : showHint ? "mt-auto" : "my-auto"}`}>
        <Thread messages={[...messages, ...sent]} />
        {!compact && <Composer onSend={send} />}
      </LayerView>
      {showHint && (
        <p className="mt-3 mb-auto text-center text-sm text-(--s-muted)">
          <span className="pointer-coarse:hidden">Select any words in the answer to ask about them.</span>
          <span className="hidden pointer-coarse:inline">Press and hold a word to ask about it.</span>
        </p>
      )}
      {(showViews ?? !(compact || screen)) && <Views view={threads.open ? "open" : threads.threads.length ? "minimized" : "select"} onView={show} />}
    </div>
  );
}
