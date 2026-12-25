"use client";

import { useCallback, useEffect, useState } from "react";
import { settled } from "./logic";
import { answer, begin, retry, step, stop } from "./sim";
import type { Story } from "./stories";

const TICK = 200;
const REST = 4500;

/** How long the wall tile waits before answering for you. */
const THINK = 2500;

export function useHandoffDemo(story: Story, { autoplay, still }: { autoplay: boolean; still: boolean }) {
  // With motion reduced, a tile shows one moment instead of playing.
  const [run, setRun] = useState(() => (still ? step(begin(story.helpers), story.helpers, 2) : begin(story.helpers)));
  // Counts the runs, so each one shows the split again.
  const [round, setRound] = useState(0);
  const done = settled(run.helpers);
  const restart = useCallback(() => {
    setRun(begin(story.helpers));
    setRound((n) => n + 1);
  }, [story]);

  useEffect(() => {
    if (still || done) return;
    const timer = window.setInterval(() => setRun((r) => step(r, story.helpers, TICK / 1000)), TICK);
    return () => window.clearInterval(timer);
  }, [still, done, story]);

  const reply = useCallback((id: string, said: string) => setRun((r) => answer(r, id, said)), []);
  const again = useCallback((id: string) => setRun((r) => retry(r, id)), []);
  const skip = useCallback((id: string) => setRun((r) => stop(r, id)), []);
  const failed = run.helpers.find((h) => h.status === "failed")?.id;
  const asking = run.helpers.find((h) => h.status === "needs-you");

  useEffect(() => {
    if (!autoplay || !asking?.question) return;
    const first = asking.question.options[0]!;
    const timer = window.setTimeout(() => reply(asking.id, first), THINK);
    return () => window.clearTimeout(timer);
  }, [autoplay, asking?.id, asking?.question, reply]);

  useEffect(() => {
    if (!autoplay || !failed) return;
    const timer = window.setTimeout(() => again(failed), THINK);
    return () => window.clearTimeout(timer);
  }, [autoplay, failed, again]);

  useEffect(() => {
    if (!autoplay || !done) return;
    const timer = window.setTimeout(restart, REST);
    return () => window.clearTimeout(timer);
  }, [autoplay, done, restart]);

  return { helpers: run.helpers, done, round, restart, reply, retry: again, stop: skip };
}
