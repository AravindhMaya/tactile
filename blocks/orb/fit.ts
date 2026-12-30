// How an orb is redrawn for its size. No DOM, tested.
import type { OrbKind, OrbSettings } from "./settings";

/** Rows closer than this many CSS pixels merge into a pattern of their own. */
const ROW_GAP = 2.7;

/** How small the orb is: 0 from 180 px up, 1 at 56 px and below. */
export const smallness = (size: number) => Math.min(1, Math.max(0, (180 - size) / 124));

/** As many rows or particles as fit: a small orb gets fewer, and draws them larger. */
export function amountFor(kind: OrbKind, size: number, settings: Pick<OrbSettings, "density" | "particles">): number {
  if (kind === "swarm") return Math.min(settings.particles, Math.max(130, Math.round(size * size * 0.09)));
  if (kind !== "mesh" && kind !== "threads") return 0;
  const across = Math.PI * 0.31 * size * (1 + 0.27 * smallness(size));
  return Math.min(settings.density, Math.max(10, Math.round(across / ROW_GAP)));
}
