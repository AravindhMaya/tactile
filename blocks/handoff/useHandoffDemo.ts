"use client";

import { useEffect, useState } from "react";
import { settled } from "./logic";
import { add, answer, begin, redirect, retry, step, stop, type Run } from "./sim";
import type { Story } from "./stories";

const TICK = 200;
/** On a self-playing tile: how long a question or a failure is shown before the demo handles it. */
const HOLD = 1800;
const REST = 4500;

export function useHandoffDemo(story: Story, { autoplay, still }: { autoplay: boolean; still: boolean }) {
  const scripts = [...story.helpers, ...story.extras];
  const fresh = () => begin(story.helpers);
  // With motion reduced, a tile shows one telling moment instead of playing.
  const [run, setRun] = useState<Run>(() => (still ? step(step(fresh(), scripts, 4.5), scripts, 0.1) : fresh()));
  const done = settled(run.helpers);
  const busy = run.helpers.some((h) => h.status === "working" || h.status === "waiting");

  useEffect(() => {
    if (still || !busy) return;
    const timer = window.setInterval(() => setRun((r) => step(r, [...story.helpers, ...story.extras], TICK / 1000)), TICK);
    return () => window.clearInterval(timer);
  }, [still, busy, story]);

  const stuck = run.helpers.find((h) => h.status === "needs-you" || h.status === "failed");
  const stuckId = stuck?.id;
  const stuckStatus = stuck?.status;
  const choice = stuck?.question?.options[0] ?? "";

  useEffect(() => {
    if (!autoplay || !stuckId) return;
    const timer = window.setTimeout(() => setRun((r) => (stuckStatus === "failed" ? retry(r, stuckId) : answer(r, stuckId, choice))), HOLD);
    return () => window.clearTimeout(timer);
  }, [autoplay, stuckId, stuckStatus, choice]);

  useEffect(() => {
    if (!autoplay || !done) return;
    const timer = window.setTimeout(() => setRun(begin(story.helpers)), REST);
    return () => window.clearTimeout(timer);
  }, [autoplay, done, story]);

  return {
    helpers: run.helpers,
    done,
    available: story.extras.filter((s) => !run.helpers.some((h) => h.id === s.id)).map(({ id, name, task }) => ({ id, name, task })),
    add: (who: string, task: string) =>
      setRun((r) => {
        const script = story.extras.find((s) => s.id === who);
        return script ? add(r, { ...script, task }) : r;
      }),
    answer: (id: string, said: string) => setRun((r) => answer(r, id, said)),
    send: (id: string, said: string) => setRun((r) => redirect(r, id, said)),
    stop: (id: string) => setRun((r) => stop(r, id)),
    retry: (id: string) => setRun((r) => retry(r, id)),
    restart: () => setRun(begin(story.helpers)),
  };
}
