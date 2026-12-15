/**
 * The five stages of one wait.
 * quiet: nothing shows (the first 200 ms, handled by useAwaiting). appear: fades and grows in. working: the steady chase.
 * long: after about 5 s it slows and its threads lengthen. leaving: the dots gather and fade as the reply arrives.
 */
export const STAGES = ["appear", "working", "long", "leaving"] as const;
export type LoaderStage = (typeof STAGES)[number];

/** ms the fade-in takes. */
export const APPEAR_MS = 500;
/** ms after the loader shows before it counts as a long wait (about 5 s after the request, counting the 200 ms delay). */
export const LONG_AFTER_MS = 4800;
/** ms the slow-down takes. */
export const SLOW_MS = 1200;
/** ms the exit takes. */
export const LEAVE_MS = 600;

export const toStage = (value: unknown): LoaderStage => (STAGES.includes(value as LoaderStage) ? (value as LoaderStage) : "working");

const smooth = (x: number): number => {
  const k = Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 1;
  return k * k * (3 - 2 * k);
};

export interface Look {
  /** 0 to 1, how visible. */
  alpha: number;
  /** 0 to 1, how big against its full size. */
  scale: number;
  /** Multiplier on trail length. */
  tail: number;
  /** Multiplier on speed. */
  rate: number;
}

const LONG_TAIL = 1.5;
const LONG_RATE = 0.55;

/**
 * How the loader looks `ms` into a stage. `from` is the stage before leaving, so an exit carries on from a long wait without a jump.
 */
export function look(stage: LoaderStage, ms: number, from: LoaderStage = "working"): Look {
  const t = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const stayed = from === "long";
  if (stage === "appear") {
    const k = smooth(t / APPEAR_MS);
    return { alpha: k, scale: 0.55 + 0.45 * k, tail: 1, rate: 1 };
  }
  if (stage === "long") {
    const k = smooth(t / SLOW_MS);
    return { alpha: 1, scale: 1, tail: 1 + (LONG_TAIL - 1) * k, rate: 1 - (1 - LONG_RATE) * k };
  }
  if (stage === "leaving") {
    const k = smooth(t / LEAVE_MS);
    return { alpha: 1 - k, scale: 1 - 0.65 * k, tail: stayed ? LONG_TAIL : 1, rate: stayed ? LONG_RATE : 1 };
  }
  return { alpha: 1, scale: 1, tail: 1, rate: 1 };
}
