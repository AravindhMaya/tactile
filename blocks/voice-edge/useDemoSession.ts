import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DEMO } from "./data";
import { clamp01, speechLevel, type VoiceState } from "./levels";

/** Length of each step, in 100 ms ticks. */
const STEPS: { state: VoiceState; len: number; cue?: true }[] = [
  { state: "idle", len: 14 },
  { state: "listening", len: 26 },
  { state: "typing", len: 30 },
  { state: "ending", len: 10, cue: true },
  { state: "thinking", len: 22 },
  { state: "speaking", len: 28 },
];

export interface DemoSession {
  state: VoiceState;
  level: number;
  transcript: string;
  typed: string;
  reply: string;
  replyProgress: number;
}

const slice = (text: string, p: number) => text.slice(0, Math.round(clamp01(p) * text.length));

/**
 * A pretend conversation for the preview: a made-up voice level and the words that go with it.
 * With `play` it runs the whole turn on a loop; otherwise it holds `forced` and keeps the voice moving.
 * With reduced motion nothing moves: the state is held with a fixed, middling level.
 */
export function useDemoSession(play: boolean, forced: VoiceState, turnCue: boolean): DemoSession {
  const reduced = useReducedMotion();
  const [t, setT] = useState(0);
  const [voice, setVoice] = useState(0);
  const count = useRef(0);
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      count.current += 1;
      setT(count.current);
      setVoice((v) => speechLevel(v, count.current, Math.random()));
    }, 100);
    return () => clearInterval(id);
  }, [reduced]);

  const steps = STEPS.filter((s) => turnCue || !s.cue);
  const total = steps.reduce((n, s) => n + s.len, 0);
  let state = forced;
  let age = t % 40;
  let len = 40;
  if (play && !reduced) {
    let at = t % total;
    const step = steps.find((s) => (at < s.len ? true : ((at -= s.len), false))) ?? steps[0]!;
    state = step.state;
    age = at;
    len = step.len;
  }
  if (reduced) age = len;

  const talking = state === "listening" || state === "typing" || state === "speaking";
  const level = talking ? (reduced ? 0.6 : voice) : 0;
  const heard = state === "listening" ? age / (len * 0.85) : 1;
  return {
    state,
    level,
    transcript: state === "idle" ? "" : slice(DEMO.user, heard),
    typed: state === "typing" ? slice(DEMO.typed, play ? age / (len - 6) : 1) : "",
    reply: DEMO.reply,
    replyProgress: state === "speaking" ? age / len : 0,
  };
}

