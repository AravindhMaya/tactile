"use client";

import { useCallback, useMemo, useRef } from "react";

type AudioCtor = typeof AudioContext;

export function useAudio() {
  const ctx = useRef<AudioContext | null>(null);

  /** Create or wake the audio context. Call from a user gesture so browsers allow sound. */
  const unlock = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!ctx.current) {
      const Ctor: AudioCtor | undefined =
        window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!Ctor) return null;
      ctx.current = new Ctor();
    }
    if (ctx.current.state === "suspended") void ctx.current.resume();
    return ctx.current;
  }, []);

  const tone = useCallback(
    (frequency: number, seconds: number, peak: number, type: OscillatorType) => {
      const ac = unlock();
      if (!ac || peak <= 0) return;
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(peak, t + 0.008);
      gain.gain.setValueAtTime(peak, t + Math.max(0.01, seconds - 0.06));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    },
    [unlock],
  );

  /** 800 Hz, 0.4 s. */
  const beep = useCallback((volume: number) => tone(800, 0.4, 0.35 * volume, "sine"), [tone]);
  /** A short, quiet click for each change. */
  const tick = useCallback((volume: number) => tone(1900, 0.03, 0.06 * volume, "triangle"), [tone]);

  return useMemo(() => ({ unlock, beep, tick }), [unlock, beep, tick]);
}
