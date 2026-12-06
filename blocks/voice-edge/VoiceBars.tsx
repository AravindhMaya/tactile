"use client";

import { useRef, type RefObject } from "react";
import { type VoiceState } from "./edge";
import { BAR_COUNT, barHeight } from "./effects";
import { useFrame } from "./useVoiceLevel";

interface Props {
  state: VoiceState;
  level: RefObject<number>;
  colors: readonly [string, string];
  /** Height, percent. */
  height: number;
  /** Bar width, px. */
  width: number;
}

/** Bars that sit where the reply text would be: they swell in the middle with your voice. */
export default function VoiceBars({ state, level, colors, height, width }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useFrame((now) => {
    const bars = root.current?.children;
    if (!bars) return;
    const tone = state === "listening" || state === "ending" ? colors[0] : state === "idle" ? "var(--s-muted)" : colors[1];
    Array.from(bars).forEach((el, i) => {
      const s = (el as HTMLElement).style;
      s.height = `${barHeight(i, state, level.current, now, height).toFixed(1)}px`;
      s.background = tone;
    });
  });
  return (
    <div ref={root} aria-hidden="true" className="flex h-9 items-center justify-center" style={{ gap: Math.max(2, width) }}>
      {Array.from({ length: BAR_COUNT }, (_, i) => <i key={i} className="block shrink-0 rounded-full opacity-90" style={{ width, height: 3 }} />)}
    </div>
  );
}
