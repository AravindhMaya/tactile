"use client";

import { useCallback, useEffect, useState } from "react";
import { settled } from "./logic";
import { answer, begin, step, type Script } from "./sim";
import type { Story } from "./stories";

const TICK = 200;
const REST = 4500;

/** How long the wall tile waits before answering for you. */
const THINK = 2500;

/** So far the block covers working and asking, not failing. */
const plain = (scripts: Script[]): Script[] => scripts.map((s) => ({ ...s, fail: undefined }));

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

  const reply = useCallback((id: string, said: string) => setRun((r) => answer(r, id, said)), []);
  const asking = run.helpers.find((h) => h.status === "needs-you");

  useEffect(() => {
    if (!autoplay || !asking?.question) return;
    const first = asking.question.options[0]!;
    const timer = window.setTimeout(() => reply(asking.id, first), THINK);
    return () => window.clearTimeout(timer);
  }, [autoplay, asking?.id, asking?.question, reply]);

  useEffect(() => {
    if (!autoplay || !done) return;
    const timer = window.setTimeout(restart, REST);
    return () => window.clearTimeout(timer);
  }, [autoplay, done, restart]);

  return { helpers: run.helpers, done, round, restart, reply };
}
