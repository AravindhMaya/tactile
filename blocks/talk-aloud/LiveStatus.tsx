"use client";

import { Pause, Play, Volume2 } from "lucide-react";
import type { TalkState } from "./types";

interface Props {
  state: TalkState;
  rate: number;
  /** Sound was blocked until the page is tapped. */
  blocked: boolean;
  /** Words left unsaid after the person cut in. */
  unsaid: number;
  showUnsaid: boolean;
  onToggle: () => void;
  onRate: () => void;
  onShowUnsaid: () => void;
  onContinue: () => void;
  onSound: () => void;
  onAgain: () => void;
}

const LABEL: Partial<Record<TalkState, string>> = { thinking: "Thinking", speaking: "Speaking", paused: "Paused", cut: "Listening", done: "Said" };
const chip = "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-(--ta-soft) px-3 text-[13px] font-medium text-(--ta-ink) outline-offset-2 outline-(--ta-ink) focus-visible:outline-2";
const icon = "grid size-9 cursor-pointer place-items-center rounded-[10px] text-(--ta-muted) outline-offset-2 outline-(--ta-ink) hover:bg-(--ta-soft) hover:text-(--ta-ink) focus-visible:outline-2";

/** One line under a live reply: what the voice is doing, and what you can do about it. */
export default function LiveStatus({ state, rate, blocked, unsaid, showUnsaid, onToggle, onRate, onShowUnsaid, onContinue, onSound, onAgain }: Props) {
  const label = LABEL[state];
  if (!label) return null;
  // Listening is the person's colour; the agent's moments take the reply's colour.
  const dot = state === "cut" ? "var(--ta-listen, #2f6bff)" : state === "done" ? "var(--ta-muted)" : "var(--ta-hl)";
  const busy = state === "thinking" || state === "speaking" || state === "cut";
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-(--ta-muted)">
      <span aria-hidden="true" className={`mr-0.5 size-[7px] rounded-full ${busy ? "motion-safe:animate-pulse" : ""}`} style={{ background: dot }} />
      <span className="font-medium text-(--ta-ink)">{label}</span>
      {state === "speaking" && blocked && (
        <button type="button" onClick={onSound} className={`${chip} ml-1.5`}><Volume2 size={14} aria-hidden />Tap for sound</button>
      )}
      {state === "cut" && unsaid > 0 && <span>· {unsaid} {unsaid === 1 ? "word" : "words"} not said</span>}
      <span className="ml-auto inline-flex items-center gap-1.5">
        {(state === "speaking" || state === "paused") && (
          <>
            <button type="button" onClick={onToggle} aria-label={state === "speaking" ? "Pause" : "Resume"} className={icon}>
              {state === "speaking" ? <Pause size={16} fill="currentColor" aria-hidden /> : <Play size={16} fill="currentColor" aria-hidden />}
            </button>
            <button type="button" onClick={onRate} aria-label={`Speed ${rate}x`} className={`${chip} tabular-nums`}>{rate}x</button>
          </>
        )}
        {state === "cut" && unsaid > 0 && (
          <>
            <button type="button" onClick={onShowUnsaid} aria-expanded={showUnsaid} className={chip}>{showUnsaid ? "Hide" : "Show"}</button>
            <button type="button" onClick={onContinue} className={chip}>Continue</button>
          </>
        )}
        {state === "done" && <button type="button" onClick={onAgain} aria-label="Say it again" className={icon}><Volume2 size={18} aria-hidden /></button>}
      </span>
    </div>
  );
}
