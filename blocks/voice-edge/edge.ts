// Motion maths for Voice Edge. No DOM: every function maps (state, level, time) to numbers, so it can be tested.

export const STATES = ["idle", "listening", "ending", "thinking", "speaking"] as const;
export type VoiceState = (typeof STATES)[number];

/** How long the pull-in before a reply lasts, in ms. */
export const ENDING_MS = 1000;
/** One pass of the thinking sweep, in ms, and the width of its tile, in px. */
export const SWEEP_MS = 4500;
export const SWEEP_PX = 700;

export interface EdgeInput {
  state: VoiceState;
  /** 0 to 1, smoothed. */
  level: number;
  /** The person is typing while voice stays on: the light follows the voice a little softer. */
  typing: boolean;
  /** Pull the light in before the reply. Off: the ending moment looks like thinking. */
  turnCue: boolean;
  /** Time in the current state, ms. */
  inState: number;
  /** Clock, ms. Drives the sweep. */
  now: number;
  /** User tuning as multipliers, 1 is the default look. */
  tune?: EdgeTune;
}

export interface EdgeTune {
  /** How far the light spreads. */
  spread: number;
  /** How strong the light and its glow are. */
  strength: number;
  /** How far the glow reaches: its blur and size. */
  reach: number;
}

const NO_TUNE: EdgeTune = { spread: 1, strength: 1, reach: 1 };

export interface EdgeFrame {
  /** How far the light spreads from the centre, in percent of the width. 0 is a faint still edge. */
  spread: number;
  /** Opacity, blur (px) and extra size (px) of the soft glow behind the ring. */
  glow: { opacity: number; blur: number; pad: number };
  /** Which colour the light is: the first, or the second while speaking. */
  hot: 0 | 1;
  /** Slow low-contrast flow instead of a spread. Value is the sweep offset in px, or null. */
  sweep: number | null;
  /** Opacity of the sharp ring. */
  ring: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Rises and falls like a voice, never leaves 0 to 1. Used until a real level arrives. */
export function standInVoice(state: VoiceState, now: number): number {
  if (state !== "listening" && state !== "speaking") return 0;
  const phase = state === "speaking" ? 2.1 : 0;
  const body = Math.abs(Math.sin(now * 0.011 + phase) * Math.sin(now * 0.0037 + 1.3));
  const breath = 0.6 + 0.4 * Math.abs(Math.sin(now * 0.0053 + phase * 3));
  const gate = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(now * 0.0021 + phase));
  return clamp01(body * breath * gate * 1.6);
}

/** Level follows the voice quickly up and a little slower down, so the edge never flickers. */
export function follow(prev: number, next: number): number {
  return clamp01(prev * 0.4 + next * 0.6);
}

/** The spread the light settles at when motion is reduced. */
export const STILL_SPREAD = 26;

export function edgeFrame(input: EdgeInput): EdgeFrame {
  const f = baseFrame(input);
  const t = input.tune ?? NO_TUNE;
  if (t === NO_TUNE) return f;
  return {
    ...f,
    spread: f.spread * t.spread,
    glow: { opacity: Math.min(1, f.glow.opacity * t.strength), blur: f.glow.blur * t.reach, pad: f.glow.pad * t.reach },
    ring: Math.min(1, f.ring * Math.max(0.25, t.strength)),
  };
}

function baseFrame({ state, level, typing, turnCue, inState, now }: EdgeInput): EdgeFrame {
  const lv = clamp01(level);
  const shown: VoiceState = state === "ending" && !turnCue ? "thinking" : state;

  if (shown === "idle") return { spread: 0, glow: { opacity: 0, blur: 14, pad: 7 }, hot: 0, sweep: null, ring: 1 };

  if (shown === "ending") {
    const t = clamp01(inState / ENDING_MS);
    // Ease in: the light holds, then draws in toward the middle.
    const spread = lerp(34, 3, t * t);
    return { spread, glow: { opacity: 1, blur: 14, pad: 8 }, hot: 0, sweep: null, ring: 1 };
  }

  if (shown === "thinking") {
    return { spread: 0, glow: { opacity: 0.55, blur: 14, pad: 8 }, hot: 0, sweep: ((now % SWEEP_MS) / SWEEP_MS) * SWEEP_PX, ring: 1 };
  }

  const spread = 6 + lv * 42;
  const hot = shown === "speaking" ? 1 : 0;
  // Typing while listening: the same spread, a little softer.
  if (typing && shown === "listening") return { spread, glow: { opacity: 0.45 + lv * 0.55, blur: 10 + lv * 18, pad: 5 + lv * 9 }, hot, sweep: null, ring: 0.8 };
  return { spread, glow: { opacity: 0.55 + lv * 0.45, blur: 12 + lv * 24, pad: 6 + lv * 12 }, hot, sweep: null, ring: 1 };
}

const smooth = (t: number) => t * t * (3 - 2 * t);
/** How many stops ease the light in. More is smoother. */
const BAND_STEPS = 8;

/** CSS gradient for one frame. `hot` and `second` are the two colours, `think` the thinking colour, `floor` how strong the quiet part of the edge is (percent). */
export function gradient(frame: EdgeFrame, hot: string, second: string, think: string, floor = 22): string {
  const colour = frame.hot ? second : hot;
  const dim = `color-mix(in srgb, ${colour} ${floor}%, transparent)`;
  if (frame.sweep !== null) return `linear-gradient(90deg, ${dim}, color-mix(in srgb, ${think} 55%, transparent), ${dim})`;
  if (frame.spread <= 0) return dim;
  // The light eases in and out (smoothstep), so there is no pointed peak or straight ramp.
  const at = (v: number) => Math.min(100, Math.max(0, v)).toFixed(1);
  const stop = (alpha: number, pos: number) => `color-mix(in srgb, ${colour} ${alpha.toFixed(1)}%, transparent) ${at(pos)}%`;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= BAND_STEPS; i++) {
    const t = i / BAND_STEPS;
    const alpha = floor + (100 - floor) * smooth(t);
    left.push(stop(alpha, 50 - frame.spread * (1 - t)));
    if (i < BAND_STEPS) right.unshift(stop(alpha, 50 + frame.spread * (1 - t)));
  }
  return `linear-gradient(90deg, ${dim}, ${[...left, ...right].join(", ")}, ${dim})`;
}

export const LABELS: Record<VoiceState, string> = {
  idle: "Idle",
  listening: "Listening",
  ending: "About to answer",
  thinking: "Thinking",
  speaking: "Speaking",
};

/** What a screen reader hears. Typing changes the wording, not the state. */
export function announce(state: VoiceState, typing: boolean): string {
  return state === "listening" && typing ? "Listening while you type" : LABELS[state];
}

export const PALETTE = {
  light: { first: "#2f6bff", second: "#9a4dff" },
  dark: { first: "#6ea8ff", second: "#c79bff" },
} as const;
