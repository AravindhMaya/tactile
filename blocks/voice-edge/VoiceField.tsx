"use client";

import type { ReactNode } from "react";
import { barHeights, wordsOf, wordTones, accentOf, type WordTone } from "./levels";
import { useVoice } from "./VoiceEdge";

export interface VoiceFieldProps {
  /** Words heard so far (the words field). */
  transcript?: string;
  /** What the reader has typed while voice is on. Shown in place of the bars or words. */
  typed?: string;
  /** The assistant's reply, and how much of it has been spoken, 0 to 1 (the words field). */
  reply?: string;
  replyProgress?: number;
  placeholder?: string;
  /** Your own text box, shown when field is "none". */
  children?: ReactNode;
  className?: string;
}

const TONE: Record<WordTone, string> = { lit: "text-(--s-ink)", next: "text-(--ve-c)", dim: "text-(--s-muted)" };

/** What fills the composer in voice mode. */
export default function VoiceField({ transcript = "", typed = "", reply = "", replyProgress = 0, placeholder = "Voice mode on", children, className = "" }: VoiceFieldProps) {
  const { state, level, field, tick, still } = useVoice();
  const accent = accentOf(state);
  const wrap = `flex h-10 min-w-0 flex-1 items-center overflow-hidden text-[15px] ${className}`;
  if (field === "none") return <div className={wrap}>{children}</div>;

  if (state === "typing" && typed) {
    return (
      <div className={`${wrap} text-(--s-ink)`}>
        <span className="truncate">{typed}</span>
        <span aria-hidden className={`ml-0.5 h-[18px] w-0.5 shrink-0 bg-(--ve-ac) ${still ? "" : "ve-think"}`} />
      </div>
    );
  }

  if (field === "bars") {
    const bars = barHeights(state, level, tick);
    return (
      <div aria-hidden className={`${wrap} justify-between gap-[2px]`} style={{ color: accent === "muted" ? "var(--s-muted)" : `var(--ve-${accent})` }}>
        {bars.map((h, i) => (
          <span key={i} className="w-[3px] shrink-0 rounded-full bg-current" style={{ height: `${Math.max(3, h * 32)}px`, transition: still ? "none" : "height 100ms linear" }} />
        ))}
      </div>
    );
  }

  // words
  const speaking = state === "speaking";
  const line = speaking ? reply : transcript;
  if (!line) return <div className={`${wrap} text-(--s-muted)`}>{placeholder}</div>;
  const words = wordsOf(line);
  const tones = speaking ? wordTones(words.length, replyProgress) : words.map<WordTone>(() => (state === "thinking" || state === "ending" ? "dim" : "lit"));
  return (
    <div className={`${wrap} ${state === "thinking" && !still ? "ve-dim" : ""}`}>
      <span className="truncate">
        {words.map((w, i) => (
          <span key={i} className={`${TONE[tones[i] ?? "dim"]} transition-colors duration-150`}>
            {w}{" "}
          </span>
        ))}
      </span>
    </div>
  );
}
