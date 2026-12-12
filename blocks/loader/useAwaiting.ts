import { useEffect, useRef, useState } from "react";
import { remaining, toDelay, toMinShow } from "./timing";

interface Options {
  /** ms to wait before the loader appears. Default 200. */
  delay?: number;
  /** ms the loader stays once shown. Default 400. */
  minShow?: number;
}

/**
 * Turns "the agent is working" into "show the loader".
 * Fast replies show nothing; slow ones show it without flicker.
 */
export function useAwaiting(waiting: boolean, options: Options = {}): boolean {
  const delay = toDelay(options.delay);
  const minShow = toMinShow(options.minShow);
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (waiting) {
      if (visible) return;
      const id = window.setTimeout(() => {
        shownAt.current = Date.now();
        setVisible(true);
      }, delay);
      return () => window.clearTimeout(id);
    }
    if (!visible) return;
    const id = window.setTimeout(() => setVisible(false), remaining(Date.now(), shownAt.current, minShow));
    return () => window.clearTimeout(id);
  }, [waiting, visible, delay, minShow]);

  return visible;
}
