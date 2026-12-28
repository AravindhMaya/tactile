"use client";

import { useEffect, useState } from "react";

const REST = 1100;

/** True once the review can begin: the work is finished and, if `hold` is set, has been seen finished for a moment. */
export function useArrival(finished: boolean, hold: boolean): boolean {
  const [rested, setRested] = useState(false);
  useEffect(() => {
    if (!finished) return;
    const timer = window.setTimeout(() => setRested(true), REST);
    return () => {
      window.clearTimeout(timer);
      setRested(false);
    };
  }, [finished]);
  return finished && (rested || !hold);
}
