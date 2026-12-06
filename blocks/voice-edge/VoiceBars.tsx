"use client";

import { useRef, type RefObject } from "react";
import { type VoiceState } from "./edge";
import { SPREAD_STEP, barHeight, ease, pushLevel, spreadHeight, type BarsMotion } from "./effects";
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
  /** `spread`: the voice starts in the middle and travels outward. `wave`: the whole row moves together. */
  motion: BarsMotion;
  /** Travel speed, percent. */
  speed: number;
  /** Smoothness, percent. */
  smooth: number;
}

/** Bars that sit where the reply text would be: they swell in the middle with your voice. */
export default function VoiceBars({ state, level, colors, height, width, gap, count, motion, speed, smooth }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const history = useRef<number[]>([]);
  const heights = useRef<number[]>([]);
  const last = useRef({ now: 0, step: 0 });
  useFrame((now) => {
    const bars = root.current?.children;
    if (!bars) return;
    const dt = Math.min(64, Math.max(0, now - (last.current.now || now)));
    last.current.now = now;
    const half = Math.ceil(count / 2) + 1;
    if (history.current.length !== half) history.current = Array.from({ length: half }, () => 0);
    if (heights.current.length !== count) heights.current = Array.from({ length: count }, () => 3);
    const listening = state === "listening" || state === "ending" || state === "speaking";
    if (now - last.current.step >= SPREAD_STEP / Math.max(0.2, speed / 100)) {
      last.current.step = now;
      history.current = pushLevel(history.current, listening ? level.current : 0);
    }
    const tone = state === "listening" || state === "ending" ? colors[0] : state === "idle" ? "var(--s-muted)" : colors[1];
    Array.from(bars).forEach((el, i) => {
      const s = (el as HTMLElement).style;
      const spread = motion === "spread" && state !== "thinking" && state !== "idle";
      const target = spread ? spreadHeight(i, count, history.current, height) : barHeight(i, state, level.current, now, height, count);
      heights.current[i] = dt === 0 ? target : ease(heights.current[i] ?? target, target, dt, smooth);
      s.height = `${Math.max(width, heights.current[i]).toFixed(1)}px`;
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
