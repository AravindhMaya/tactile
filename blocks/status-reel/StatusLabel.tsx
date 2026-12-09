"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import StatusIcon from "./StatusIcon";
import { STATUS, elapsed, toState, type StatusState } from "./states";
import { HOLD_MS, useHold } from "./useHold";
import "./status.css";

export interface StatusLabelProps {
  state: StatusState;
  /** Corner radius in px. The default is a full pill. */
  radius?: number;
  /** "plain" has no pill: icon and words, to sit in a message as the agent's own line. */
  variant?: "pill" | "plain";
  /** Your own wording, e.g. "Reading files". */
  label?: string;
  /** Light sweeps across the words while work is in progress. */
  shimmer?: boolean;
  /** Show the time taken after this many seconds in progress. `false` hides it. */
  timerAfter?: number | false;
  /** Completed fades to neutral, so finished runs don't stay lit. */
  settle?: boolean;
  /** Given, a press and hold stops the run while it is in progress. */
  onStop?: () => void;
  /** Announce changes to screen readers. Turn off in long lists. */
  announce?: boolean;
  className?: string;
}

function useSeconds(running: boolean, resetKey: string) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    setSeconds(0);
    if (!running) return;
    const from = Date.now();
    const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - from) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [running, resetKey]);
  return seconds;
}

/** One pill that says what the agent is doing. It stretches to fit each state. */
export default function StatusLabel({ state: raw, variant = "pill", radius = 999, label, shimmer = true, timerAfter = 10, settle = true, onStop, announce = true, className = "" }: StatusLabelProps) {
  const state = toState(raw);
  const { tone, live, label: fallback } = STATUS[state];
  const text = label?.trim() || fallback;
  const seconds = useSeconds(live && timerAfter !== false, state);
  const stoppable = Boolean(onStop) && live;
  const { holding, armed, handlers } = useHold(onStop, live ? "live" : state);
  const content = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number>();

  useLayoutEffect(() => {
    const node = content.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setWidth(node.offsetWidth));
    watch.observe(node);
    return () => watch.disconnect();
  }, [stoppable]);

  const inner = (
    <span ref={content} className="sr-content">
      <StatusIcon key={state} state={state} />
      <span key={text} className={`sr-text ${shimmer && live ? "sr-shimmer" : ""}`}>
        {text}
      </span>
      {live && timerAfter !== false && seconds >= timerAfter && <span className="sr-time">{elapsed(seconds)}</span>}
    </span>
  );
  const shared = { className: `sr-pill ${className}`, "data-tone": tone, "data-variant": variant, "data-settle": settle && state === "completed", style: { width, borderRadius: variant === "pill" ? Math.max(0, radius) : undefined } };

  return (
    <span className="sr-label">
      {stoppable ? (
        <button type="button" {...shared} {...handlers} aria-label={armed ? "Press again to stop" : `${text}. Hold to stop`}>
          <span className="sr-fill" data-holding={holding} style={{ transitionDuration: holding ? `${HOLD_MS}ms` : "150ms" }} />
          {inner}
        </button>
      ) : (
        <span {...shared}>{inner}</span>
      )}
      <span className="sr-only" role={announce ? "status" : undefined}>
        {announce ? text : ""}
      </span>
    </span>
  );
}
