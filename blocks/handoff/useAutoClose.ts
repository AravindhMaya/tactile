"use client";

import { useEffect, useRef, type PointerEvent, type RefObject } from "react";

const AWAY = 4000;

/**
 * Closes what is open a while after the mouse leaves. Touch has no pointer to leave with,
 * and someone using the keyboard inside the block is still reading, so neither closes it.
 */
export function useAutoClose(active: boolean, root: RefObject<HTMLElement | null>, close: () => void) {
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), [active]);

  return {
    onPointerEnter: () => window.clearTimeout(timer.current),
    onPointerLeave: (e: PointerEvent) => {
      if (!active || e.pointerType !== "mouse") return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        if (!root.current?.querySelector(":focus-visible")) close();
      }, AWAY);
    },
  };
}
