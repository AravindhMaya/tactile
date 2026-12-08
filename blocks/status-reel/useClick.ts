import { useCallback, useEffect, useRef } from "react";

/** A short dial click. Silent where audio is unavailable. */
export function useClick() {
  const context = useRef<AudioContext | null>(null);
  useEffect(() => () => void context.current?.close(), []);
  return useCallback(() => {
    if (typeof AudioContext === "undefined") return;
    const ac = (context.current ??= new AudioContext());
    const tone = ac.createOscillator();
    const gain = ac.createGain();
    tone.frequency.value = 1500;
    gain.gain.setValueAtTime(0.04, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.03);
    tone.connect(gain).connect(ac.destination);
    tone.start();
    tone.stop(ac.currentTime + 0.03);
  }, []);
}
