"use client";

import { useCallback, useEffect, useRef } from "react";
import { standInVoice } from "@/blocks/voice-edge/edge";

/**
 * A 0 to 1 level for a voice light, made from the reply: each spoken word gives a small pulse that fades.
 * Browsers don't expose the volume of their own speech, so this stands in for it.
 * `listen()` plays a short stand-in of the person's voice, for when they cut in.
 */
export function useTalkLevel() {
  const level = useRef(0);
  const target = useRef(0);
  const listenUntil = useRef(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (now < listenUntil.current) target.current = standInVoice("listening", now);
      else target.current *= Math.pow(0.992, dt);
      level.current += (target.current - level.current) * Math.min(1, dt / 70);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pulse = useCallback(() => {
    target.current = 0.45 + Math.random() * 0.5;
  }, []);
  const listen = useCallback((ms = 1600) => {
    listenUntil.current = performance.now() + ms;
  }, []);
  const quiet = useCallback(() => {
    listenUntil.current = 0;
    target.current = 0;
  }, []);

  return { level, pulse, listen, quiet };
}
