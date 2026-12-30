// How the orb moves through a conversation. No DOM and no React, so it can be tested and reused.

export type OrbState = "idle" | "listening" | "thinking" | "speaking";
export const STATES: OrbState[] = ["idle", "listening", "thinking", "speaking"];

/** Resting energy, how much the voice adds, and the pace of time. */
const MOODS: Record<OrbState, { rest: number; voice: number; pace: number }> = {
  idle: { rest: 0.04, voice: 0, pace: 0.55 },
  listening: { rest: 0.14, voice: 0.6, pace: 1 },
  thinking: { rest: 0.24, voice: 0, pace: 1.15 },
  speaking: { rest: 0.22, voice: 0.75, pace: 1.2 },
};

/** Everything the shaders read about the moment. The three state values fade between 0 and 1. */
export interface Motion {
  time: number;
  energy: number;
  voice: number;
  listen: number;
  think: number;
  speak: number;
  /** Time spent thinking and speaking. Speeding up `time` itself would make the shape jump. */
  thinkTime: number;
  speakTime: number;
}

export const newMotion = (): Motion => ({ time: 4, energy: 0.04, voice: 0, listen: 0, think: 0, speak: 0, thinkTime: 0, speakTime: 0 });

export const toState = (state: unknown): OrbState => (STATES.includes(state as OrbState) ? (state as OrbState) : "idle");
const hears = (state: OrbState) => state === "listening" || state === "speaking";
const unit = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/** Moves toward a target at the same pace whatever the frame rate. */
export const ease = (from: number, to: number, dt: number, rate: number) => from + (to - from) * (1 - Math.exp(-rate * dt));

/** A stand-in for a voice, for when no level is passed: syllables inside slow phrases, 0 to 1. */
export function standInVoice(state: OrbState, t: number): number {
  if (!hears(state)) return 0;
  const phrase = Math.max(0, 0.7 * Math.sin(t * 1.3) + 0.5 * Math.sin(t * 0.53 + 1) + 0.35);
  return unit(0.75 * Math.max(0, Math.sin(t * (state === "speaking" ? 9.5 : 6.2))) * phrase + 0.35 * phrase);
}

/** One step. The voice is quick to rise and slow to fall, so speech reads without flicker. */
export function advance(m: Motion, state: OrbState, level: number | undefined, dt: number, speed = 1, reactivity = 1): void {
  const mood = MOODS[state];
  const heard = hears(state) ? unit((level === undefined ? standInVoice(state, m.time) : unit(level)) * reactivity) : 0;
  m.voice = ease(m.voice, heard, dt, heard > m.voice ? 16 : 5);
  const energy = mood.rest + mood.voice * m.voice;
  m.energy = ease(m.energy, energy, dt, energy > m.energy ? 14 : 4.5);
  m.listen = ease(m.listen, state === "listening" ? 1 : 0, dt, 3.2);
  m.think = ease(m.think, state === "thinking" ? 1 : 0, dt, 3.2);
  m.speak = ease(m.speak, state === "speaking" ? 1 : 0, dt, 3.2);
  m.time += dt * speed * mood.pace;
  m.thinkTime += dt * speed * m.think;
  m.speakTime += dt * speed * m.speak;
}

/** The still picture of a state, for people who ask for less motion. */
export function stillMotion(state: OrbState): Motion {
  const voice = { idle: 0, listening: 0.5, thinking: 0, speaking: 0.7 }[state];
  const mood = MOODS[state];
  return { ...newMotion(), voice, energy: mood.rest + mood.voice * voice, listen: +(state === "listening"), think: +(state === "thinking"), speak: +(state === "speaking") };
}

/** Sharpest first. A slow device steps down until it keeps up; the glow goes last. */
export const QUALITY = [
  { ratio: 2, bloom: true },
  { ratio: 1.5, bloom: true },
  { ratio: 1, bloom: true },
  { ratio: 1, bloom: false },
] as const;

/** The next quality step, given the average time per frame in ms. Under 40 frames a second counts as slow. */
export const nextQuality = (step: number, frameMs: number) => (frameMs > 25 ? Math.min(QUALITY.length - 1, step + 1) : step);
