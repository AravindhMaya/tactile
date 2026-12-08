"use client";

import { useEffect, useRef, useState } from "react";
import { ui } from "./styles";

const HOLD_MS = 1200;

/** Press and hold to confirm. Assistive tech, which can't hold, presses twice instead. */
export function HoldButton({ label, disabled, pressed = false, onConfirm }: { label: string; disabled?: boolean; /** Draw it as held, for demos. */ pressed?: boolean; onConfirm: () => void }) {
  const [holding, setHolding] = useState(false);
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pointer = useRef(false);

  const start = () => {
    if (disabled || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(onConfirm, HOLD_MS);
  };
  const stop = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
    setHolding(false);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-description="Press and hold to confirm"
      className={`${ui.primary} relative flex-[2] touch-none select-none overflow-hidden @md:flex-none`}
      onPointerDown={(e) => {
        pointer.current = true;
        if (e.button === 0) start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== " " && e.key !== "Enter") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        e.preventDefault();
        stop();
      }}
      onBlur={() => {
        stop();
        setArmed(false);
      }}
      onClick={(e) => {
        const fromPointer = pointer.current || e.detail > 0;
        pointer.current = false;
        if (fromPointer) return;
        if (armed) onConfirm();
        else setArmed(true);
      }}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 bg-current/25 text-(--a-card)"
        style={{ width: holding || pressed ? "100%" : "0%", transition: `width ${holding || pressed ? HOLD_MS : 200}ms linear` }}
      />
      <span className="relative" aria-live="polite">
        {armed ? "Press again to confirm" : label}
      </span>
    </button>
  );
}
