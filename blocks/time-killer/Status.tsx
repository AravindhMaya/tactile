import { useEffect, useState } from "react";
import { ORANGE } from "./Sprites";

const WORDS = ["Thinking", "Pondering", "Noodling", "Percolating", "Mulling", "Tinkering", "Brewing"];

export const elapsed = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);

/** Working line: pulsing mark, a playful word that changes now and then, and time so far. */
export function Status({ busy, still }: { busy: boolean; still: boolean }) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!busy) return;
    setS(0);
    const start = performance.now();
    const id = window.setInterval(() => setS(Math.floor((performance.now() - start) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [busy]);

  return (
    <div className="flex h-6 items-center gap-2 px-3 text-sm text-tactile-muted">
      <svg width="12" height="12" viewBox="0 0 6 6" aria-hidden="true" shapeRendering="crispEdges"
        className={busy && !still ? "animate-pulse" : ""}>
        <path fill={ORANGE} d="M2 0h2v2h2v2h-2v2h-2v-2h-2v-2h2z" />
      </svg>
      {/* Screen readers hear the state once, not every second. */}
      <span role="status" className="sr-only">{busy ? "Thinking" : "Reply ready"}</span>
      <span aria-hidden="true">{busy ? `${WORDS[Math.floor(s / 6) % WORDS.length]}…` : "Done in"}</span>
      <span aria-hidden="true" className="tabular-nums">{elapsed(s)}</span>
    </div>
  );
}
