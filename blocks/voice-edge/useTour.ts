"use client";

import { useEffect, useState } from "react";
import { TOUR } from "./data";

/** Walks through the demo moments in a loop. Does nothing while `on` is false. `loop` counts finished passes. */
export function useTour(on: boolean) {
  const [n, setN] = useState(0);
  const step = n % TOUR.length;
  useEffect(() => {
    if (!on) return;
    const id = window.setTimeout(() => setN((c) => c + 1), TOUR[step]!.ms);
    return () => window.clearTimeout(id);
  }, [on, n, step]);
  return { ...TOUR[step]!, loop: Math.floor(n / TOUR.length) };
}

/** Types `text` out one letter at a time while `on`, like speech turning into words. */
export function useStream(text: string, on: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (!on) return;
    const id = window.setInterval(() => setN((c) => Math.min(text.length, c + 1)), 55);
    return () => window.clearInterval(id);
  }, [text, on]);
  return on ? text.slice(0, n) : "";
}
