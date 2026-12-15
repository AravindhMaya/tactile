/** Wait before a loader first appears, so a fast reply never flashes one. */
export const SHOW_AFTER_MS = 200;
/** Once shown, how long a loader stays, so it never flickers away. */
export const MIN_SHOW_MS = 400;

const ms = (value: unknown, fallback: number) => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback);

export const toDelay = (value: unknown) => ms(value, SHOW_AFTER_MS);
export const toMinShow = (value: unknown) => ms(value, MIN_SHOW_MS);

/** How much longer a loader shown at `shownAt` must stay up. Never negative. */
export function remaining(now: number, shownAt: number, minShow: number): number {
  const left = shownAt + minShow - now;
  return Number.isFinite(left) && left > 0 ? left : 0;
}
