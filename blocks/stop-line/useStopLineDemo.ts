"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { placeOf, suggested } from "./logic";
import type { Job } from "./sample";
import type { PlanStep } from "./types";

const TICKS = 20;
/** Time to see the plan before it starts, and to pull the line back after letting go. */
const LOOK = 1500;
const GRACE = 1600;
/** What the wall tile does at the line, then how long it rests. */
const LEAVE = 2200;
const RELEASE = 1900;
const REST = 2600;

interface Moment {
  done: number;
  /** Ticks into the running step; null between steps. */
  tick: number | null;
  /** How many items each finished step dealt with. */
  counts: number[];
}

interface Script {
  job: Job;
  speed: number;
  /** The wall tile: starts near the stop, makes the choices itself, and loops. */
  loop: boolean;
}

/** A pretend agent that really does hold at the line. It rests while the block is off screen. */
export function useStopLineDemo({ job, speed, loop }: Script) {
  const safe = suggested(job.steps);
  const first: Moment = loop ? { done: safe - 1, tick: 6, counts: Array(safe - 1).fill(job.items.length) } : { done: 0, tick: null, counts: [] };
  const [moment, setMoment] = useState(first);
  const [stop, setStop] = useState<string | null | undefined>(undefined);
  const [out, setOut] = useState<string[]>([]);
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState(true);
  const box = useRef<HTMLDivElement>(null);

  const { done, tick, counts } = moment;
  const total = job.steps.length;
  const kept = job.items.length - out.length;
  const steps: PlanStep[] = job.steps.map((s, i) => {
    const goal = s.count ?? kept;
    const detail = i < done ? `${counts[i]} ${s.unit}` : i === done && tick !== null ? `${Math.round((goal * tick) / TICKS)} of ${goal}` : undefined;
    return { id: s.id, label: s.label, check: s.check, undoable: s.undoable, verb: s.verb, detail, status: i < done ? "done" : i === done && tick !== null ? "running" : "waiting" };
  });
  const place = placeOf(steps, stop);
  const finished = done === total;
  const held = !finished && tick === null && done > 0 && done === place;

  const restart = useCallback(() => {
    setMoment({ done: 0, tick: null, counts: [] });
    setStop(undefined);
    setOut([]);
    setRound((n) => n + 1);
  }, []);
  const leaveOut = useCallback((id: string, gone: boolean) => setOut((all) => (gone ? [...all.filter((x) => x !== id), id] : all.filter((x) => x !== id))), []);

  useEffect(() => {
    if (!box.current) return;
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? true));
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const later = (ms: number, act: () => void) => {
      const timer = window.setTimeout(act, (ms * 100) / speed);
      return () => window.clearTimeout(timer);
    };
    if (finished) {
      if (!loop || still) return;
      return later(REST, () => {
        setMoment({ done: safe - 1, tick: 6, counts: Array(safe - 1).fill(job.items.length) });
        setStop(undefined);
        setOut([]);
      });
    }
    if (held) {
      // With reduced motion the tile stays at the moment that matters.
      if (!loop || still) return;
      if (!out.length) return later(LEAVE, () => setOut([job.items[0]?.id ?? ""]));
      return later(RELEASE, () => setStop(null));
    }
    if (tick === null) return later(done === 0 ? LOOK : counts.length && stop !== undefined && done >= safe ? GRACE : 80, () => setMoment({ done, tick: 0, counts }));
    return later((job.steps[done]?.ms ?? 1000) / TICKS, () => setMoment(tick < TICKS ? { done, tick: tick + 1, counts } : { done: done + 1, tick: null, counts: [...counts, kept] }));
  }, [seen, finished, held, tick, done, counts, stop, out, loop, speed, job, kept, safe]);

  const items = job.items.map((i) => ({ ...i, out: out.includes(i.id) }));
  const going = !finished && !held && tick === null && done >= 1 && stop !== undefined;
  const say = finished
    ? job.say.done(items.filter((i) => !i.out), items.filter((i) => i.out))
    : held
      ? job.say.stopped
      : going
        ? "Going on. Pull the line back to stop me."
        : place === total
          ? done >= safe ? "Going on with what you kept." : "I’ll go to the end without stopping."
          : place < safe
            ? "I’ll show you what I find first."
            : job.say.start;
  return { box, round, steps, items, stop, say, setStop, leaveOut, restart };
}
