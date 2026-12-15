import { TAU, rotX, rotY, toDots, type Vec } from "./trails.ts";

/** sweep: dots sweep one pattern, a beat apart. tripod: evenly spread while the whole cage swings. free: each dot wanders on its own. */
export const SWINGS = ["sweep", "tripod", "free"] as const;
export type TetherSwing = (typeof SWINGS)[number];

export const toSwing = (value: unknown): TetherSwing => (SWINGS.includes(value as TetherSwing) ? (value as TetherSwing) : "sweep");

/** A point on a sphere round the centre: `az` round, `el` up, `len` away. */
const sphere = (az: number, el: number, len: number): Vec => [Math.cos(el) * Math.cos(az) * len, Math.sin(el) * len, Math.cos(el) * Math.sin(az) * len];

/**
 * Where each dot hangs from the still centre, in world units. `lap` counts laps and may be any real number.
 * sweep and tripod repeat exactly every lap, so a loop never jumps.
 */
export function tetherPoints(swing: TetherSwing, count: number, lap: number): Vec[] {
  const n = toDots(count);
  const phase = (Number.isFinite(lap) ? lap : 0) * TAU;
  const out: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const share = (i * TAU) / n;
    if (swing === "tripod") {
      const dot = sphere(share, 0.45, 28 + 5 * Math.sin(2 * phase));
      out.push(rotY(rotX(dot, 0.8 * Math.sin(phase)), phase));
    } else if (swing === "free") {
      const t = phase * 1.1;
      const x = Math.sin(t * (0.9 + i * 0.31) + i) * 34;
      const y = Math.sin(t * (1.3 - i * 0.17) + i * 2) * 22;
      const z = Math.cos(t * (0.7 + i * 0.23) + i * 3) * 34;
      const length = 26 + 6 * Math.sin(phase * 1.4 + i);
      const reach = Math.hypot(x, y, z) || 1;
      out.push([(x / reach) * length, (y / reach) * length, (z / reach) * length]);
    } else {
      out.push(sphere(phase + share, 0.85 * Math.sin(2 * phase + share), 28 + 6 * Math.sin(2 * phase + 2 * share)));
    }
  }
  return out;
}
