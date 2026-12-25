"use client";

import { useEffect, useState } from "react";

/** closed: the task alone. open: it grows around one plain block. apart: it draws back and the block is the helpers. */
export type Phase = "closed" | "open" | "apart";

const OPEN_AT = 400;
const APART_AT = 1600;

export function useSplit(play: boolean, reduced: boolean) {
  const [phase, setPhase] = useState<Phase>(play ? "closed" : "apart");

  useEffect(() => {
    if (!play || reduced) return;
    const open = window.setTimeout(() => setPhase("open"), OPEN_AT);
    const apart = window.setTimeout(() => setPhase("apart"), APART_AT);
    return () => {
      window.clearTimeout(open);
      window.clearTimeout(apart);
    };
  }, [play, reduced]);

  return reduced ? "apart" : phase;
}

/** While the helpers are still one block, only its outer corners are rounded. */
export function joinedRadius(i: number, count: number, columns: number) {
  const rows = Math.ceil(count / columns);
  const top = i < columns;
  const bottom = Math.floor(i / columns) === rows - 1;
  const left = i % columns === 0;
  const right = i % columns === columns - 1 || i === count - 1;
  return [top && left, top && right, bottom && right, bottom && left].map((outer) => (outer ? "14px" : "0px")).join(" ");
}
