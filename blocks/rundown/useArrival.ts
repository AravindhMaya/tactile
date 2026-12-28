"use client";

import { useEffect, useState } from "react";

const SHOW = 1300;

/** True for a moment at the start, while the routine changes are shown before they fold away. */
export function useArrival(on: boolean): boolean {
  const [arriving, setArriving] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setArriving(false), SHOW);
    return () => window.clearTimeout(timer);
  }, []);
  return on && arriving;
}
