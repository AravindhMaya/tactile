import { useCallback, useState } from "react";

/** The height of an element as it changes. Zero while there is none. */
export function useHeight() {
  const [height, setHeight] = useState(0);
  const ref = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const watcher = new ResizeObserver(() => setHeight(el.offsetHeight));
    watcher.observe(el);
    return () => {
      watcher.disconnect();
      setHeight(0);
    };
  }, []);
  return [ref, height] as const;
}
