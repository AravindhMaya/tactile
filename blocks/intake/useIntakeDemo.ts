"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { answerAt, fix, itemsAt, leaveOut, NEAR_FAULT, next, START, undo, type Moment, type Script } from "./demo";
import { FAULT } from "./sample";

const REDUCED = "(prefers-reduced-motion: reduce)";

/** Plays the script on a timer. It rests while the block is off screen. */
export function useIntakeDemo(script: Script) {
  const { kind, problem, speed, loop } = script;
  const first = loop ? NEAR_FAULT : START;
  const [moment, setMoment] = useState<Moment>(first);
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState(true);
  const box = useRef<HTMLDivElement>(null);

  const restart = useCallback(() => {
    setMoment(first);
    setRound((n) => n + 1);
  }, [first]);

  useEffect(() => {
    if (!box.current) return;
    const watcher = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? true));
    watcher.observe(box.current);
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!seen) return;
    const still = window.matchMedia(REDUCED).matches;
    // With reduced motion the tile goes to the moment that matters and stays there.
    const step = still && loop ? (moment.stage === "asking" ? null : { after: 0, to: { stage: "asking", n: 0 } as Moment }) : next(moment, { kind, problem, speed, loop }, first);
    if (!step) return;
    const timer = window.setTimeout(() => {
      setMoment(step.to);
      if (moment.stage === "done") setRound((n) => n + 1);
    }, step.after);
    return () => window.clearTimeout(timer);
  }, [seen, moment, kind, problem, speed, loop, first]);

  // The id ends in the item's place: "page-14".
  const places = (ids: string[]) => ids.map((id) => Number(id.split("-").at(-1)));
  const actions = {
    fix: (id: string) => setMoment((m) => fix(m, places([id]))),
    fixAll: (ids: string[]) => setMoment((m) => fix(m, places(ids))),
    leaveOut: (ids: string[]) => setMoment((m) => leaveOut(m, places(ids))),
    undo: () => setMoment(undo),
    close: () => setMoment((m) => ({ stage: "closed", n: m.n })),
    startAgain: () => setMoment(START),
  };
  // From the last sheet to the last word, the answer is still on its way.
  const ready = moment.stage !== "reading" && moment.stage !== "answering";
  // Roughly how wide the line is while it has nothing under it. The item set aside makes it longer.
  const alone = moment.stage === "opening" || moment.stage === "reading";
  const line = !alone ? 0 : moment.n > FAULT ? 246 : 192;
  return { box, round, line, closed: moment.stage === "closed", items: itemsAt(moment, script), answer: answerAt(moment, script), ready, restart, ...actions };
}
