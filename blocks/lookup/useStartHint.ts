import { useEffect, useState, type RefObject } from "react";
import { anchorRange, seedThread } from "./text";
import { pickRange, type Picked } from "./useSelection";

/**
 * A starting point for first-time readers: a sample phrase already picked, with its button.
 * It goes for good once they press anywhere else in the block or a note exists.
 */
export function useStartHint(on: boolean, rootRef: RefObject<HTMLElement | null>, hasNotes: boolean, messages: Parameters<typeof seedThread>[0], quote: string) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [done, setDone] = useState(false);
  if (on && hasNotes && !done) setDone(true);
  const showing = on && !done && !hasNotes;

  useEffect(() => {
    const root = rootRef.current;
    const sample = showing ? seedThread(messages, quote) : null;
    if (!root || !sample) return;
    // Measure again whenever the phrase may have moved.
    const place = () => {
      const range = anchorRange(root, sample.anchor);
      setPicked(range ? pickRange(root, range) : null);
    };
    const observer = new ResizeObserver(place);
    observer.observe(root);
    window.addEventListener("scroll", place, true);
    void document.fonts.ready.then(place);
    const press = (e: Event) => {
      if (!(e.target as Element).closest("[data-lookup-pill]")) setDone(true);
    };
    root.addEventListener("pointerdown", press);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", place, true);
      root.removeEventListener("pointerdown", press);
    };
  }, [showing, rootRef, messages, quote]);

  return showing ? picked : null;
}
