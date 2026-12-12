export const SHAPES = ["wavy", "crown", "two"] as const;
export type TrailShape = (typeof SHAPES)[number];
export type Vec = [number, number, number];

export const TAU = Math.PI * 2;
/** Camera distance. Smaller is stronger perspective. */
export const FOCAL = 150;
/** The world is about 100 units across. */
export const WORLD = 100;
/** Dots per loop is a count from 2 to 5. */
export const MIN_DOTS = 2;
export const MAX_DOTS = 5;
/** A trails loop turns this many times slower than an arc loop, so one lap reads calmly. */
export const LAP_FACTOR = 3.7;

export const toShape = (value: unknown): TrailShape => (SHAPES.includes(value as TrailShape) ? (value as TrailShape) : "wavy");

export const toDots = (value: unknown, fallback = 4): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(MAX_DOTS, Math.max(MIN_DOTS, Math.round(value))) : fallback;

/** Trail length as a share of one lap, 10% to 60%. */
export const toTail = (value: unknown, fallback = 33): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(60, Math.max(10, value)) : fallback;

export const rotX = ([x, y, z]: Vec, a: number): Vec => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
export const rotY = ([x, y, z]: Vec, a: number): Vec => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];

/**
 * A closed loop in 3D, `angle` in radians (one lap is TAU).
 * wavy: a ring with a gentle ripple. crown: three soft waves. two: two bends, a saddle.
 */
export function shapePoint(shape: TrailShape, angle: number): Vec {
  switch (shape) {
    case "crown":
      return rotX([Math.cos(angle) * 30, Math.sin(3 * angle) * 10, Math.sin(angle) * 30], 0.65);
    case "two":
      return rotY([Math.sin(angle) * 32, Math.sin(2 * angle) * 15, Math.cos(angle) * 28], 0.5);
    default:
      return rotX([Math.cos(angle) * 30, Math.sin(2 * angle) * 8, Math.sin(angle) * 30], 0.75);
  }
}

export interface Projected {
  x: number;
  y: number;
  /** Perspective scale: above 1 is near, below 1 is far. */
  scale: number;
  z: number;
}

export function project([x, y, z]: Vec): Projected {
  const scale = FOCAL / (FOCAL + z);
  return { x: x * scale, y: y * scale, scale, z };
}

/** Dots sit an equal share of a lap apart, and all move at one steady speed. */
export const dotAngle = (index: number, count: number, lap: number): number => lap * TAU + (index * TAU) / count;

/** Newest point first, then back along the path. `tail` is a share of one lap. */
export function trailPoints(shape: TrailShape, index: number, count: number, lap: number, tail: number, samples: number): Projected[] {
  const span = (tail / 100) * TAU;
  const out: Projected[] = [];
  for (let j = 0; j <= samples; j++) out.push(project(shapePoint(shape, dotAngle(index, count, lap) - (j / samples) * span)));
  return out;
}


export const pulsePhase = (lap: number, index: number, count: number): number => {
  const phase = lap * 3 + index / Math.max(1, count);
  return phase - Math.floor(phase);
};

/** How much a pulse lights a spot `along` the thread (0 dot, 1 end): a soft swell, 0 to 1. */
export const pulseWeight = (along: number, phase: number): number => Math.exp(-(((along - phase) / 0.14) ** 2));

/** A dot's radius in world units: its own size multiplied by perspective. */
export const dotRadius = (size: number, scale: number): number => 4 * (Number.isFinite(size) ? Math.min(3, Math.max(0.3, size)) : 1) * scale;
