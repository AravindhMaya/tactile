// Orb motion maths. No DOM, no React: everything is a pure function of time, state and level,
// so the same numbers can drive canvas, SVG or a shader.

export type OrbState = "idle" | "listening" | "thinking" | "speaking";
export const STATES: OrbState[] = ["idle", "listening", "thinking", "speaking"];

export interface Mood {
  /** Resting energy, 0 to 1. */
  base: number;
  /** How much the input level adds on top, 0 to 1. */
  live: number;
  /** Colour sweep, turns per second. */
  spin: number;
  /** How fast the shapes drift. */
  drift: number;
}

export const MOODS: Record<OrbState, Mood> = {
  idle: { base: 0.05, live: 0, spin: 0.04, drift: 0.5 },
  listening: { base: 0.12, live: 0.85, spin: 0.07, drift: 1 },
  thinking: { base: 0.18, live: 0, spin: 0.38, drift: 0.7 },
  speaking: { base: 0.2, live: 0.8, spin: 0.1, drift: 1.5 },
};

/** Energy shown when motion is off: enough to tell the states apart in a still picture. */
export const STILL: Record<OrbState, number> = { idle: 0.05, listening: 0.35, thinking: 0.2, speaking: 0.5 };

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** A stand-in for a microphone or a voice: syllables inside slow phrases. Always 0 to 1. */
export function simulatedLevel(state: OrbState, t: number): number {
  if (state === "idle" || state === "thinking") return 0;
  const rate = state === "speaking" ? 9.5 : 6.2;
  const phrase = Math.max(0, 0.7 * Math.sin(t * 1.3) + 0.5 * Math.sin(t * 0.53 + 1) + 0.25);
  const syllable = Math.max(0, Math.sin(t * rate));
  return clamp01(0.6 * syllable * phrase + 0.2 * phrase * Math.abs(Math.sin(t * 3.1 + 2)));
}

/** Where the orb wants to be: the state's resting energy plus the live level. */
export function targetEnergy(state: OrbState, level: number, t: number, reactivity = 1): number {
  const mood = MOODS[state];
  const swell = state === "thinking" ? 0.08 * (0.5 + 0.5 * Math.sin(t * 1.6)) : 0;
  return clamp01(mood.base + swell + mood.live * clamp01(level) * reactivity);
}

/** Move toward a target: quick to rise, slower to fall, whatever the frame rate. */
export function follow(current: number, target: number, dt: number, rise = 16, fall = 4.5): number {
  const rate = target > current ? rise : fall;
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/** Outline offset at an angle, from -energy to +energy. Three harmonics, so it never looks like a circle wobbling. */
export function radial(theta: number, phase: number, energy: number): number {
  return energy * (0.55 * Math.sin(2 * theta + phase) + 0.3 * Math.sin(3 * theta - phase * 1.4 + 1.7) + 0.15 * Math.sin(5 * theta + phase * 2.1 + 0.6));
}

/** Smooth value from -1 to 1 at a point in space. Used to ripple a sphere. */
export function noise3(x: number, y: number, z: number, phase: number): number {
  return (Math.sin(x * 3.1 + y * 1.7 + phase) + 0.7 * Math.sin(y * 4.3 - z * 2.9 - phase * 1.3 + 1.2) + 0.5 * Math.sin(z * 5.1 + x * 2.3 + phase * 1.8 + 2.1)) / 2.2;
}

/** The shape of a voice across a width, x from -1 to 1: a few waves of different pitch under a soft edge. */
export function wave(x: number, depth: number, phase: number): number {
  const edge = Math.pow(Math.max(0, Math.cos((x * Math.PI) / 2)), 0.8);
  return edge * (0.6 * Math.sin(x * 3.2 + phase * 1.3 + depth * 1.4) + 0.3 * Math.sin(x * 7.1 - phase * 2.1 + depth * 2.3) + 0.1 * Math.sin(x * 12 + phase * 3 + depth * 3));
}

/** A slow, small breath so even an idle orb is alive. */
export const breath = (t: number) => 1 + 0.02 * Math.sin(t * 1.1);
