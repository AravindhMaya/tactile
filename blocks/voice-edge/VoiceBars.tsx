"use client";

import { useRef, type RefObject } from "react";
import { type VoiceState } from "./edge";
import { barHeight } from "./effects";
import { useFrame } from "./useVoiceLevel";

interface Props {
  state: VoiceState;
  level: RefObject<number>;
  colors: readonly [string, string];
  /** Height, percent. */
  height: number;
  /** Bar width, px. */
  width: number;
  /** Space between bars, px. */
  gap: number;
  /** How many bars. */
  count: number;
}

/** Bars that sit where the reply text would be: they swell in the middle with your voice. */
export default function VoiceBars({ state, level, colors, height, width, gap, count }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useFrame((now) => {
    const bars = root.current?.children;
    if (!bars) return;
    const tone = state === "listening" || state === "ending" ? colors[0] : state === "idle" ? "var(--s-muted)" : colors[1];
    Array.from(bars).forEach((el, i) => {
      const s = (el as HTMLElement).style;
      s.height = `${Math.max(width, barHeight(i, state, level.current, now, height, count)).toFixed(1)}px`;
      s.background = tone;
      // The outer bars fade, so the row softens at its ends.
      const edge = 1 - Math.abs((i - (count - 1) / 2) / (count / 2)) ** 2;
      s.opacity = (state === "idle" ? 0.45 : 0.35 + 0.65 * edge).toFixed(2);
    });
  });
  return (
    <div ref={root} aria-hidden="true" className="flex h-10 w-full items-center justify-center overflow-hidden" style={{ gap }}>
      {Array.from({ length: count }, (_, i) => <i key={i} className="block shrink-0 rounded-full" style={{ width, height: width }} />)}
    </div>
  );
}
