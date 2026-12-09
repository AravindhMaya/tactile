// Pure motion rules for the reel. Positions are in labels.

/** Share of speed kept each frame after a flick. */
const FRICTION = 0.9;
/** Share of the remaining gap closed each frame while settling. */
const SETTLE = 0.18;
const MIN_SPEED = 0.02;
/** Degrees between neighbouring labels, and the radius of the drum in px. */
const ANGLE = 22;
const RADIUS = 210;

export const clamp = (n: number, last: number) => Math.min(Math.max(last, 0), Math.max(0, n || 0));

export interface Glide {
  position: number;
  speed: number;
  target: number | null;
}

/** Advance one frame. `done` is true once it rests on a label. */
export function step({ position, speed, target }: Glide, last: number): Glide & { done: boolean } {
  if (target === null && Math.abs(speed) > MIN_SPEED) {
    const next = clamp(position + speed, last);
    return { position: next, speed: next === position + speed ? speed * FRICTION : 0, target: null, done: false };
  }
  const goal = clamp(target ?? Math.round(position), last);
  const next = position + (goal - position) * SETTLE;
  const done = Math.abs(goal - next) < 0.003;
  return { position: done ? goal : next, speed: 0, target: goal, done };
}

/** Where a label sits on the drum, `offset` labels from the centre. */
export function place(offset: number) {
  const radians = (offset * ANGLE * Math.PI) / 180;
  const away = Math.abs(offset);
  return {
    transform: `translate3d(0, ${(Math.sin(radians) * RADIUS).toFixed(2)}px, ${((Math.cos(radians) - 1) * RADIUS).toFixed(2)}px) rotateX(${(-offset * ANGLE).toFixed(2)}deg) scale(${(1 + Math.max(0, 1 - away) * 0.35).toFixed(3)})`,
    opacity: away > 3.2 ? 0 : Math.max(0.08, 1 - away * 0.34),
  };
}
