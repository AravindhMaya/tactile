import { useCallback, useEffect, useState } from "react";
import type { Game, Kind } from "./game";

const BEST_KEY = "tactile:time-killer:best";

function loadBest(): Record<Kind, number> {
  try {
    const v = JSON.parse(window.localStorage.getItem(BEST_KEY) ?? "{}");
    return { runner: Number(v.runner) || 0, glide: Number(v.glide) || 0 };
  } catch {
    return { runner: 0, glide: 0 };
  }
}

/** Best score per game, kept in this browser. `frozen` stops previews from saving. */
export function useBestScores(frozen: boolean) {
  const [best, setBest] = useState<Record<Kind, number>>({ runner: 0, glide: 0 });
  useEffect(() => setBest(loadBest()), []);
  const record = useCallback((g: Game) => {
    if (frozen) return;
    setBest((b) => {
      if (g.score <= b[g.kind]) return b;
      const next = { ...b, [g.kind]: g.score };
      try { window.localStorage.setItem(BEST_KEY, JSON.stringify(next)); } catch { /* storage is optional */ }
      return next;
    });
  }, [frozen]);
  return { best, record };
}
