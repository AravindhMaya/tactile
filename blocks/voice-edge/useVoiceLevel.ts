"use client";

import { useEffect, useRef, type RefObject } from "react";
import { ENDING_MS, follow, standInVoice, type VoiceState } from "./edge";
import { endingLevel, react } from "./effects";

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

interface Input {
  state: VoiceState;
  /** A real microphone level. Without it a stand-in voice plays. */
  given?: RefObject<number>;
  /** The person is typing while voice stays on: the voice is followed a little softer. */
  typing: boolean;
  reactivity: number;
  /** When the current state began, on the `performance.now()` clock. */
  since: RefObject<number>;
}

/**
 * One voice level for every layer, in refs so nothing re-renders. `raw` is the voice with reactivity applied (the edge smooths it itself);
 * `smooth` rises fast and falls slowly, for the layers that draw it directly.
 */
export function useVoiceLevel(input: Input) {
  const raw = useRef(0);
  const smooth = useRef(0);
  const live = useRef(input);
  live.current = input;
  useFrame((now) => {
    const l = live.current;
    const voice = l.state === "ending" ? endingLevel(now - l.since.current, ENDING_MS) : l.given ? l.given.current : standInVoice(l.state, now);
    raw.current = react(voice, l.reactivity, l.typing);
    smooth.current = follow(smooth.current, raw.current);
  });
  return { raw, smooth };
}
