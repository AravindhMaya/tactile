import { useReducedMotion } from "motion/react";
import { useEffect, useState, type RefObject } from "react";
import { anchorRange, createAnchor, seedThread } from "./text";
import { pickRange, type Picked } from "./useSelection";

/** Timing in ms: a pause, the sweep across the phrase, then how long the button stays. */
const WAIT = 700;
const SWEEP = 800;
const HOLD = 2600;

export interface StartPick extends Picked {
  /** Still being swept across, so no button yet. */
  sweeping: boolean;
}

/**
 * Shows first-time readers the first move: a sample phrase gets selected and its button appears,
 * on repeat. It ends for good once they press in the block or a note exists.
 */
export function useStartHint(on: boolean, rootRef: RefObject<HTMLElement | null>, hasNotes: boolean, messages: Parameters<typeof seedThread>[0], quote: string) {
  const reduced = useReducedMotion();
  const [pick, setPick] = useState<StartPick | null>(null);
  const [done, setDone] = useState(false);
  if (on && hasNotes && !done) setDone(true);
  const showing = on && !done && !hasNotes;

  useEffect(() => {
    const root = rootRef.current;
    const sample = showing ? seedThread(messages, quote) : null;
    if (!root || !sample) return;
    const { messageId, start, end } = sample.anchor;
    let frame = 0;
    const began = performance.now();
    let shown = "";
    // Measured every frame, so it also follows scrolling and resizing.
    const tick = (now: number) => {
      const time = (now - began) % (WAIT + SWEEP + HOLD);
      const done = reduced ? 1 : Math.min(1, Math.max(0, (time - WAIT) / SWEEP));
      const text = root.querySelector(`[data-message-id="${CSS.escape(messageId)}"]`)?.textContent ?? "";
      const anchor = done ? createAnchor(messageId, text, start, start + Math.ceil((end - start) * done)) : null;
      const range = anchor && anchorRange(root, anchor);
      const found = range ? pickRange(root, range) : null;
      const next = found && { ...found, sweeping: done < 1 };
      const key = JSON.stringify(next);
      if (key !== shown) {
        shown = key;
        setPick(next);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const press = (e: Event) => {
      if (!(e.target as Element).closest("[data-lookup-pill]")) setDone(true);
    };
    root.addEventListener("pointerdown", press);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointerdown", press);
    };
  }, [showing, rootRef, messages, quote, reduced]);

  return showing ? pick : null;
}
