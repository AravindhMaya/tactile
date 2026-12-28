"use client";

import { useCallback, useRef, useState } from "react";

export type Action = (id: string) => void | Promise<unknown>;

const without = (list: string[], id: string) => list.filter((x) => x !== id);

/** Runs an action for a change, one at a time, and remembers which are under way and which failed. */
export function useRunOnce() {
  // A ref as well as state, so a double click can't slip in before the next render.
  const busy = useRef(new Set<string>());
  const [working, setWorking] = useState<string[]>([]);
  const [failed, setFailed] = useState<string[]>([]);

  const run = useCallback(async (id: string, action: Action) => {
    if (busy.current.has(id)) return;
    busy.current.add(id);
    setFailed((f) => without(f, id));
    try {
      const result = action(id);
      if (result instanceof Promise) {
        setWorking((w) => [...w, id]);
        await result;
      }
    } catch {
      setFailed((f) => [...f, id]);
    } finally {
      busy.current.delete(id);
      setWorking((w) => without(w, id));
    }
  }, []);

  return { run, working, failed };
}
