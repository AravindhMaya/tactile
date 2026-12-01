// Pure time helpers for Tick. No UI code lives here.

/** Largest value the countdown timer accepts: 99:59:59. */
export const TIMER_MAX = 99 * 3600 + 59 * 60 + 59;

/** Seconds in one day, used by the clock to wrap at midnight. */
export const DAY_SECONDS = 24 * 3600;

/** Keep `n` inside [min, max]. */
export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Positive modulo: mod(-1, 10) === 9. */
export function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function pad2(n: number): string {
  return String(Math.trunc(n)).padStart(2, "0");
}

export interface TimeParts {
  hours: number;
  minutes: number;
  seconds: number;
}

/** Split a whole number of seconds into hours, minutes and seconds. Negative input counts as 0. */
export function splitTime(totalSeconds: number): TimeParts {
  const total = Math.max(0, Math.floor(totalSeconds));
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/** 3725 -> "01:02:05". Hours grow past two digits when needed (stopwatch has no max). */
export function formatTime(totalSeconds: number): string {
  const { hours, minutes, seconds } = splitTime(totalSeconds);
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
}

/**
 * Parse "HH:MM:SS", "MM:SS" or "SS" into seconds.
 * Returns null for anything that is not a valid, non-negative time.
 */
export function parseTime(text: string): number | null {
  const parts = text.trim().split(":");
  if (parts.length === 0 || parts.length > 3) return null;
  if (!parts.every((p) => /^\d+$/.test(p))) return null;
  const nums = parts.map(Number);
  while (nums.length < 3) nums.unshift(0);
  const [h, m, s] = nums as [number, number, number];
  if (m > 59 || s > 59) return null;
  return h * 3600 + m * 60 + s;
}

/** Seconds elapsed since local midnight for the given date. */
export function secondsOfDay(date: Date): number {
  return date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds();
}

/** One digit window of the display. */
export interface DigitColumn {
  /** Digit currently shown, 0..base-1. */
  digit: number;
  /** How many symbols the column cycles through: 10, or 6 for tens of minutes/seconds. */
  base: number;
  /** Seconds that one step of this column is worth (e.g. 60 for minute units). */
  weight: number;
}

/** Break a time into its digit columns, left to right: H..H M M S S. */
export function toColumns(totalSeconds: number): DigitColumn[] {
  const { hours, minutes, seconds } = splitTime(totalSeconds);
  const hourText = pad2(hours);
  const columns: DigitColumn[] = [];
  for (let i = 0; i < hourText.length; i++) {
    const power = hourText.length - 1 - i;
    columns.push({ digit: Number(hourText[i]), base: 10, weight: 3600 * 10 ** power });
  }
  columns.push({ digit: Math.floor(minutes / 10), base: 6, weight: 600 });
  columns.push({ digit: minutes % 10, base: 10, weight: 60 });
  columns.push({ digit: Math.floor(seconds / 10), base: 6, weight: 10 });
  columns.push({ digit: seconds % 10, base: 10, weight: 1 });
  return columns;
}

/**
 * How many steps a column should roll to go from `from` to `to`.
 * Follows `direction` (+1 up, -1 down) unless that would spin more than
 * half way round, in which case the shorter way wins.
 */
export function rollDistance(from: number, to: number, base: number, direction: 1 | -1): number {
  if (from === to) return 0;
  const up = mod(to - from, base);
  const down = up - base; // negative
  const preferred = direction > 0 ? up : down;
  if (Math.abs(preferred) <= base / 2) return preferred;
  return Math.abs(up) <= Math.abs(down) ? up : down;
}
