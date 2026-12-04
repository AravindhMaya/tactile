"use client";

import { useEffect, useRef, useState } from "react";
import { type StatusStep } from "./types";

/* ───────────────────────── sequence ───────────────────────── */

const DEFAULT_MS = [1000, 1600, 1300, 1900, 1400, 1700];

export interface Run {
  idx: number;
  doneMs: number[];
  runMs: number;
  progress: number;
  totalMs: number;
  finished: boolean;
}

export function useRun(
  steps: StatusStep[],
  speed: number,
  replayKey: unknown,
  onDone?: () => void,
): Run {
  const speedRef = useRef(speed);
  const doneRef = useRef(onDone);
  useEffect(() => {
    speedRef.current = Math.max(0.1, speed);
    doneRef.current = onDone;
  });

  const [run, setRun] = useState<Run>({
    idx: 0, doneMs: [], runMs: 0, progress: 0, totalMs: 0, finished: steps.length === 0,
  });

  useEffect(() => {
    const base = steps.map((s, i) => s.ms ?? DEFAULT_MS[i % DEFAULT_MS.length] ?? 1000);
    const doneMs: number[] = [];
    let idx = 0, v = 0, stepReal = 0, total = 0;
    let last = performance.now();
    setRun({ idx: 0, doneMs: [], runMs: 0, progress: 0, totalMs: 0, finished: base.length === 0 });
    if (base.length === 0) return;

    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - last;
      last = now;
      total += dt;
      stepReal += dt;
      v += dt * speedRef.current;
      while (idx < base.length && v >= (base[idx] ?? 0)) {
        v -= base[idx] ?? 0;
        doneMs.push(stepReal);
        stepReal = v / speedRef.current;
        idx++;
      }
      const finished = idx >= base.length;
      setRun({
        idx, doneMs: [...doneMs], runMs: stepReal,
        progress: finished ? 1 : v / (base[idx] ?? 1), totalMs: total, finished,
      });
      if (finished) {
        clearInterval(id);
        doneRef.current?.();
      }
    }, 60);
    return () => clearInterval(id);
  }, [steps, replayKey]);

  return run;
}

export const fmt = (ms: number) => {
  const s = ms / 1000;
  return s < 10 ? `${s.toFixed(1)}s` : `${Math.round(s)}s`;
};
