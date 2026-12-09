import type { ReactNode } from "react";
import type { StatusState } from "./states";

const SPIN = <path className="sr-spin" d="M8 2a6 6 0 1 1-6 6" />;

const ICONS: Record<StatusState, ReactNode> = {
  queued: <path d="M2 8h.1M8 8h.1M14 8h.1" />,
  thinking: <circle className="sr-breathe" cx="8" cy="8" r="5" fill="currentColor" />,
  working: SPIN,
  responding: (
    <g className="sr-bars">
      <line x1="3" y1="4" x2="3" y2="12" />
      <line x1="8" y1="2" x2="8" y2="14" />
      <line x1="13" y1="5" x2="13" y2="11" />
    </g>
  ),
  "needs-input": (
    <>
      <circle cx="8" cy="8" r="6" />
      <circle cx="8" cy="8" r="2" fill="currentColor" />
    </>
  ),
  completed: <path className="sr-draw" d="M2 8.5l4 4 8-9" />,
  failed: <path d="M3 3l10 10M13 3L3 13" />,
  retrying: <path className="sr-spin" d="M13.5 8A5.5 5.5 0 1 1 11 3.4M11 1v3H8" />,
  paused: <path d="M5 3v10M11 3v10" />,
  stopped: <rect x="3" y="3" width="10" height="10" rx="2" fill="currentColor" />,
};

/** One shape per state, so the state reads without colour. */
export default function StatusIcon({ state }: { state: StatusState }) {
  return (
    <svg className="sr-icon" viewBox="0 0 16 16" aria-hidden="true">
      {ICONS[state]}
    </svg>
  );
}
