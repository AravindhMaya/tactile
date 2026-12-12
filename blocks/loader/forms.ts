export const FORMS = ["arc", "orbit", "trails"] as const;
export type LoaderForm = (typeof FORMS)[number];

/** One dot, in units of a 48-unit box. `delay` is a share of one loop. */
export interface Dot {
  x: number;
  y: number;
  size: number;
  delay: number;
  opacity: number;
}

export const BOX = 48;
/** Arc dots sit on a shallow arch: a medium lead, a small high middle, a large anchor. */
export const ARC: readonly Dot[] = [
  { x: 0, y: 14, size: 5.6, delay: 0, opacity: 0.9 },
  { x: 19, y: 8, size: 4, delay: 0.14, opacity: 0.9 },
  { x: 37, y: 16, size: 7.2, delay: 0.28, opacity: 0.9 },
];
export const ARC_HEIGHT = 28;
/** Orbit dots taper into a trail. Each runs the loop slightly late, so the trail stretches and bunches. */
export const ORBIT: readonly Dot[] = [
  { x: 0, y: 0, size: 7.2, delay: 0, opacity: 1 },
  { x: 0, y: 0, size: 5, delay: 0.1, opacity: 0.6 },
  { x: 0, y: 0, size: 3.2, delay: 0.2, opacity: 0.32 },
];
export const ORBIT_RADIUS = 18;

export const toForm = (value: unknown): LoaderForm => (FORMS.includes(value as LoaderForm) ? (value as LoaderForm) : "arc");

/** Whole pixels between 16 and 160. Anything else (NaN, negative, huge) falls back to the default. */
export const toSize = (value: unknown, fallback = 48): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(160, Math.max(16, Math.round(value))) : fallback;

/** Seconds for one loop, between 0.4 and 6. */
export const toSpeed = (value: unknown, fallback = 1.4): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(6, Math.max(0.4, value)) : fallback;
