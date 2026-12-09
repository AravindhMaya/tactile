import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

export const HOLD_MS = 800;

/** Press and hold to fire, once. Screen readers, which can't hold, press twice. */
export function useHold(onFire: (() => void) | undefined, resetKey: string) {
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<number>(undefined);
  const fired = useRef(false);

  const cancel = () => {
    window.clearTimeout(timer.current);
    setHolding(false);
  };
  const fire = () => {
    cancel();
    setArmed(false);
    if (fired.current) return;
    fired.current = true;
    onFire?.();
  };
  const start = () => {
    if (fired.current) return;
    cancel();
    setHolding(true);
    timer.current = window.setTimeout(fire, HOLD_MS);
  };

  useEffect(() => {
    fired.current = false;
    setArmed(false);
    return cancel;
  }, [resetKey]);

  const isKey = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";

  return {
    holding,
    armed,
    handlers: {
      onPointerDown: (e: PointerEvent) => e.button === 0 && start(),
      onPointerUp: cancel,
      onPointerLeave: cancel,
      onPointerCancel: cancel,
      onBlur: cancel,
      onContextMenu: (e: MouseEvent) => e.preventDefault(),
      onKeyDown: (e: KeyboardEvent) => {
        if (!isKey(e)) return;
        e.preventDefault();
        if (!e.repeat) start();
      },
      onKeyUp: (e: KeyboardEvent) => {
        if (!isKey(e)) return;
        e.preventDefault();
        cancel();
      },
      // A click with no pointer and no key behind it comes from assistive tech.
      onClick: (e: MouseEvent) => {
        if (e.detail !== 0) return;
        if (armed) fire();
        else setArmed(true);
      },
    },
  };
}
