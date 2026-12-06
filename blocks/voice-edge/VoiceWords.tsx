"use client";

import { useRef, type RefObject } from "react";
import { type VoiceState } from "./edge";
import { wordGlow, wordsLit } from "./effects";
import { useFrame } from "./useVoiceLevel";

interface Props {
  state: VoiceState;
  /** What is being heard, or said. */
  text: string;
  level: RefObject<number>;
  colors: readonly [string, string];
  /** Glow on the word being heard, percent. */
  glow: number;
  /** How fast words land, percent. */
  pace: number;
  /** When the current state began, ms on the same clock as `performance.now()`. */
  since: RefObject<number>;
}

/** The words appear as they are heard, and the newest one glows. */
export default function VoiceWords({ state, text, level, colors, glow, pace, since }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const words = text.split(" ").filter(Boolean);
  useFrame((now) => {
    const lit = wordsLit(words.length, state, now - since.current, pace);
    const tone = state === "speaking" ? colors[1] : colors[0];
    Array.from(root.current?.children ?? []).forEach((el, i) => {
      const s = (el as HTMLElement).style;
      const live = (state === "listening" || state === "speaking") && i === lit - 1;
      s.opacity = i < lit ? (state === "thinking" ? "0.55" : "1") : "0";
      s.transform = live ? `scale(${(1 + level.current * 0.08).toFixed(3)})` : "none";
      s.color = live ? "var(--s-ink)" : "var(--s-muted)";
      s.textShadow = live ? `0 0 ${wordGlow(level.current, glow).toFixed(0)}px ${tone}` : "none";
    });
  });
  return (
    <div ref={root} aria-hidden="true" className="flex min-w-0 flex-1 gap-1.5 overflow-hidden whitespace-nowrap text-base">
      {words.map((w, i) => <span key={`${i}-${w}`} className="inline-block origin-left transition-[color,opacity] duration-300">{w}</span>)}
    </div>
  );
}
