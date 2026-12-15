"use client";

import { Pause, Play, Volume2, X } from "lucide-react";
import { useRef, type ReactNode } from "react";
import type { SpeechStatus } from "./useSpeech";

export interface PlayerProps {
  status: SpeechStatus;
  /** 0 to 1. */
  progress: number;
  /** "0:03 / 0:17". */
  time: string;
  rate: number;
  onToggle: () => void;
  onRate: () => void;
  onClose: () => void;
  /** Pulse until first used, so people find it. */
  hint?: boolean;
}

const ring = "outline-offset-2 outline-(--ta-ink) focus-visible:outline-2";

/** Speaker, pause and play share one spot and cross-fade, so the control never jumps. */
function Glyph({ status }: { status: SpeechStatus }) {
  const show = status === "speaking" ? "pause" : status === "idle" ? "speaker" : "play";
  const icon = (name: string, node: ReactNode) => (
    <span aria-hidden="true" className={`absolute inset-0 grid place-items-center transition-[opacity,transform] duration-200 motion-reduce:transition-none ${show === name ? "scale-100 opacity-100" : "scale-60 opacity-0"}`}>{node}</span>
  );
  return (
    <>
      {icon("speaker", <Volume2 size={18} />)}
      {icon("pause", <Pause size={16} fill="currentColor" />)}
      {icon("play", <Play size={16} fill="currentColor" />)}
    </>
  );
}

const label = (s: SpeechStatus) => (s === "idle" ? "Read reply aloud" : s === "speaking" ? "Pause" : s === "done" ? "Play again" : "Resume");

/** The speaker icon grows into a pill with time, speed and close, and folds back into the icon. */
export function PillPlayer({ status, time, rate, onToggle, onRate, onClose, hint }: PlayerProps) {
  const open = status !== "idle";
  const main = useRef<HTMLButtonElement>(null);
  return (
    <div className={`inline-flex h-9 items-center rounded-full transition-[background-color,padding] duration-300 motion-reduce:transition-none ${open ? "bg-(--ta-soft) pr-1" : ""}`}>
      <button ref={main} type="button" onClick={onToggle} aria-label={label(status)} className={`relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-full transition-colors ${open ? "text-(--ta-ink)" : "text-(--ta-muted) hover:bg-(--ta-soft) hover:text-(--ta-ink)"} ${ring}`}>
        <Glyph status={status} />
        {hint && !open && <span aria-hidden="true" className="pointer-events-none absolute inset-1 rounded-full border-2 border-(--ta-ink) motion-safe:animate-ping" />}
      </button>
      <div inert={!open} className={`flex items-center gap-0.5 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? "max-w-48 opacity-100 delay-75" : "max-w-0 opacity-0"}`}>
        <span className="px-1.5 text-xs text-(--ta-muted) tabular-nums">{time}</span>
        <button type="button" onClick={onRate} aria-label={`Speed ${rate}x`} className={`h-[26px] cursor-pointer rounded-full bg-(--ta-card) px-2 text-xs font-medium text-(--ta-ink) tabular-nums ${ring}`}>{rate}x</button>
        <button type="button" onClick={() => { onClose(); main.current?.focus(); }} aria-label="Stop reading" className={`grid size-8 cursor-pointer place-items-center rounded-full text-(--ta-ink) hover:bg-(--ta-card) ${ring}`}><X size={16} aria-hidden /></button>
      </div>
    </div>
  );
}

/** The speaker icon becomes a progress ring. Tap to pause, hold to change speed. */
export function RingPlayer({ status, progress, rate, onToggle, onRate, hint }: PlayerProps) {
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  const open = status !== "idle";
  const playing = status === "speaking" || status === "paused";
  const C = 81.7;
  return (
    <div className="inline-flex items-center gap-0.5">
      <button
        type="button"
        aria-label={`${label(status)}. Hold to change speed`}
        onPointerDown={() => {
          held.current = false;
          clearTimeout(hold.current);
          hold.current = setTimeout(() => { held.current = true; onRate(); }, 500);
        }}
        onPointerUp={() => clearTimeout(hold.current)}
        onPointerLeave={() => clearTimeout(hold.current)}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => {
          if (held.current) held.current = false;
          else onToggle();
        }}
        className={`relative grid size-9 shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full select-none ${open ? "text-(--ta-ink)" : "text-(--ta-muted) hover:text-(--ta-ink)"} hover:bg-(--ta-soft) ${ring}`}
      >
        {open && (
          <svg viewBox="0 0 30 30" aria-hidden="true" className="absolute inset-[3px] size-[30px]">
            <circle cx="15" cy="15" r="13" fill="none" stroke="var(--ta-line)" strokeWidth="2" />
            <circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - progress)} transform="rotate(-90 15 15)" className="transition-[stroke-dashoffset] duration-300 ease-linear motion-reduce:transition-none" />
          </svg>
        )}
        <span className={`relative size-full ${open ? "scale-75" : ""}`}><Glyph status={status} /></span>
        {hint && !open && <span aria-hidden="true" className="pointer-events-none absolute inset-1 rounded-full border-2 border-(--ta-ink) motion-safe:animate-ping" />}
      </button>
      {playing && <button type="button" onClick={onRate} aria-label={`Speed ${rate}x`} className={`h-7 cursor-pointer rounded-full px-1.5 text-xs font-medium text-(--ta-muted) tabular-nums hover:bg-(--ta-soft) hover:text-(--ta-ink) ${ring}`}>{rate}x</button>}
    </div>
  );
}
