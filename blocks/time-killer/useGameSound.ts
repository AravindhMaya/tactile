import { useCallback, useEffect, useRef, useState } from "react";

/** Two-note square-wave blip. */
function tone(audio: AudioContext, from: number, to: number, at: number, length: number) {
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.setValueAtTime(to, t + at);
  gain.gain.setValueAtTime(0.045, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + length + 0.01);
}

/** Sound is opt-in. Browsers only start audio after a key press or click, so call `wake` from one. */
export function useGameSound(initial: boolean, muted: boolean) {
  const [soundOn, setSoundOn] = useState(initial);
  useEffect(() => setSoundOn(initial), [initial]);
  const on = useRef(soundOn);
  on.current = soundOn && !muted;
  const audio = useRef<AudioContext | null>(null);
  const wake = useCallback(() => {
    if (!on.current) return;
    try { audio.current ??= new AudioContext(); void audio.current.resume(); } catch { /* sound is optional */ }
  }, []);
  const play = useCallback((from: number, to: number, at: number, length: number) => {
    if (on.current && audio.current?.state === "running") tone(audio.current, from, to, at, length);
  }, []);
  const toggle = useCallback(() => {
    on.current = !on.current && !muted;
    setSoundOn((v) => !v);
    wake();
  }, [muted, wake]);
  useEffect(() => () => { void audio.current?.close(); audio.current = null; }, []);
  return { soundOn, toggle, wake, play };
}
