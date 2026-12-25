"use client";

import { useCallback, useEffect, useState } from "react";
import { settled } from "./logic";
import { begin, step, type Script } from "./sim";
import type { Story } from "./stories";

const TICK = 200;
const REST = 4500;

/** The first step of the block: everyone works and finishes, with no questions or failures yet. */
const plain = (scripts: Script[]): Script[] => scripts.map((s) => ({ ...s, ask: undefined, fail: undefined }));

export function useHandoffDemo(story: Story, { autoplay, still }: { autoplay: boolean; still: boolean }) {
  // With motion reduced, a tile shows one moment instead of playing.
  const [run, setRun] = useState(() => (still ? step(begin(story.helpers), plain(story.helpers), 2) : begin(story.helpers)));
  // Counts the runs, so each one shows the split again.
  const [round, setRound] = useState(0);
  const done = settled(run.helpers);
  const restart = useCallback(() => {
    setRun(begin(story.helpers));
    setRound((n) => n + 1);
  }, [story]);

  useEffect(() => {
    if (still || done) return;
    const scripts = plain(story.helpers);
    const timer = window.setInterval(() => setRun((r) => step(r, scripts, TICK / 1000)), TICK);
    return () => window.clearInterval(timer);
  }, [still, done, story]);

  useEffect(() => {
    if (!autoplay || !done) return;
    const timer = window.setTimeout(restart, REST);
    return () => window.clearTimeout(timer);
  }, [autoplay, done, restart]);

  return { helpers: run.helpers, done, round, restart };
}
