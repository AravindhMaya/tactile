"use client";

import { useEffect, useRef, type RefObject } from "react";
import { follow, standInVoice, type VoiceState } from "./edge";
import { react } from "./effects";

/** Calls `draw(now)` every frame, and once if motion is reduced. `draw` may change on every render. */
export function useFrame(draw: (now: number) => void): void {
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const tick = (now: number) => {
      latest.current(now);
      if (!reduced) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
}

/**
 * One voice level for every layer. `raw` is what the voice does with reactivity applied (the edge smooths it itself);
 * `smooth` rises fast and falls slowly, for the layers that draw it directly. Both are 0 to 1 and live in refs, so nothing re-renders.
 * `given` is a real microphone level; without it a stand-in voice plays.
 */
export function useVoiceLevel(state: VoiceState, given: RefObject<number> | undefined, reactivity: number) {
  const raw = useRef(0);
  const smooth = useRef(0);
  const live = useRef({ state, given, reactivity });
  live.current = { state, given, reactivity };
  useFrame((now) => {
    const l = live.current;
    raw.current = react(l.given ? l.given.current : standInVoice(l.state, now), l.reactivity);
    smooth.current = follow(smooth.current, raw.current);
  });
  return { raw, smooth };
}
