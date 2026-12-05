import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { anchorRange, seedThread } from "./text";
import { pickRange, type Picked } from "./useSelection";
import { isBusy, type Threads } from "./useThreads";

type Phase = "idle" | "picked" | "open" | "minimized";

/** How long each step stays, in ms. "open" counts from when the reply has finished. */
const HOLD: Record<Phase, number> = { idle: 1200, picked: 1600, open: 2600, minimized: 2400 };
const TICK = 200;

/**
 * The preview that plays by itself: highlight, ask, answer, minimize, repeat. It waits while the
 * pointer or focus is on the block, and stops for good once the reader clicks or types in it.
 * Returns the pretend selection, for the "Ask about this" button.
 */
export function useDemoLoop(on: boolean, rootRef: RefObject<HTMLElement | null>, threads: Threads, messages: Parameters<typeof seedThread>[0], quote: string) {
  const reduced = useReducedMotion();
  const [picked, setPicked] = useState<Picked | null>(null);
  const latest = useRef({ threads, messages });
  useEffect(() => {
    latest.current = { threads, messages };
  });
  const playing = on && !reduced;

  useEffect(() => {
    const root = rootRef.current;
    if (!playing || !root) return;
    const sample = seedThread(latest.current.messages, quote);
    if (!sample) return;
    let phase: Phase = "idle";
    let waited = 0;
    latest.current.threads.load(null, false);

    const next = () => {
      const { threads } = latest.current;
      waited = 0;
      if (phase === "idle") {
        const range = anchorRange(root, sample.anchor);
        setPicked(range ? pickRange(root, range) : null);
        phase = "picked";
      } else if (phase === "picked") {
        setPicked(null);
        threads.start(sample.anchor, sample.messageText, false);
        phase = "open";
      } else if (phase === "open") {
        threads.minimize();
        phase = "minimized";
      } else {
        threads.load(null, false);
        phase = "idle";
      }
    };
    const timer = window.setInterval(() => {
      if (root.matches(":hover, :focus-within")) return;
      const { threads } = latest.current;
      const note = threads.open;
      // The question goes in once the new note exists.
      if (phase === "open" && note && !note.messages.length) return threads.ask(note, "Explain simply");
      if (phase === "open" && note && isBusy(note)) return;
      waited += TICK;
      if (waited >= HOLD[phase]) next();
    }, TICK);
    const stop = (e: Event) => {
      window.clearInterval(timer);
      // Leave the button in place if it is what the reader pressed.
      if (!(e.target as Element).closest("[data-lookup-pill]")) setPicked(null);
    };
    root.addEventListener("pointerdown", stop, { once: true });
    root.addEventListener("keydown", stop, { once: true });
    return () => {
      window.clearInterval(timer);
      root.removeEventListener("pointerdown", stop);
      root.removeEventListener("keydown", stop);
      setPicked(null);
    };
  }, [playing, rootRef, quote]);

  return playing ? picked : null;
}
