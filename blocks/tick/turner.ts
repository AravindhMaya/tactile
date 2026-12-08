// Pure motion rules for the arc turner. Positions are in minutes.

export const MAX_MINUTES = 99;
/** Share of speed kept each frame after a flick. */
const FRICTION = 0.93;
/** Share of the remaining gap closed each frame while settling. */
const SETTLE = 0.18;
/** Below this speed (minutes per frame) a flick stops gliding. */
const MIN_SPEED = 0.06;

/** Anything that is not a number counts as zero. */
export const clampMinutes = (n: number) => Math.min(MAX_MINUTES, Math.max(0, n || 0));

export interface Glide {
  position: number;
  speed: number;
  /** Whole minute being settled on, once the glide has slowed. */
  target: number | null;
}

/** Advance one frame. `done` is true once it rests on a whole minute. */
export function step({ position, speed, target }: Glide): Glide & { done: boolean } {
  if (target === null && Math.abs(speed) > MIN_SPEED) {
    const next = clampMinutes(position + speed);
    return { position: next, speed: next === position + speed ? speed * FRICTION : 0, target: null, done: false };
  }
  const goal = target ?? Math.round(position);
  const next = position + (goal - position) * SETTLE;
  const done = Math.abs(goal - next) < 0.003;
  return { position: done ? goal : next, speed: 0, target: goal, done };
}
