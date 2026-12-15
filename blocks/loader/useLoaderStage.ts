import { useEffect, useRef, useState } from "react";
import { APPEAR_MS, LEAVE_MS, LONG_AFTER_MS, type LoaderStage } from "./stage";
import { useAwaiting } from "./useAwaiting";

interface Options {
  /** ms to wait before the loader appears. Default 200. */
  delay?: number;
  /** ms the loader stays once shown. Default 400. */
  minShow?: number;
}

/**
 * Like useAwaiting, and also says which stage of the wait it is in, and keeps the loader on screen
 * for a moment after the reply so it can leave gracefully. Render the loader while `visible` is true.
 */
export function useLoaderStage(waiting: boolean, options: Options = {}): { visible: boolean; stage: LoaderStage } {
  const shown = useAwaiting(waiting, options);
  const [stage, setStage] = useState<LoaderStage>("appear");
  const [leaving, setLeaving] = useState(false);
  const [wasShown, setWasShown] = useState(shown);
  const timers = useRef<number[]>([]);

  // Decide in the same render that `shown` flips, so the loader never unmounts and remounts between the two.
  if (shown !== wasShown) {
    setWasShown(shown);
    if (shown) {
      setStage("appear");
      setLeaving(false);
    } else {
      setLeaving(true);
    }
  }

  useEffect(() => {
    const clear = () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };
    clear();
    if (shown) {
      timers.current = [window.setTimeout(() => setStage("working"), APPEAR_MS), window.setTimeout(() => setStage("long"), LONG_AFTER_MS)];
    } else if (leaving) {
      // Reduced motion: no exit to play, so leave at once.
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      timers.current = [window.setTimeout(() => setLeaving(false), reduced ? 0 : LEAVE_MS)];
    }
    return clear;
  }, [shown, leaving]);

  return { visible: shown || leaving, stage: shown ? stage : "leaving" };
}
