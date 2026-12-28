"use client";

import { useCallback, useEffect, useState } from "react";
import { CHANGES, STEPS } from "./sample";
import type { ChangeStatus, Step } from "./types";

interface Shot {
  /** How long to wait before this moment, in ms. */
  after: number;
  open?: string | null;
  preview?: string;
  set?: [id: string, status: ChangeStatus];
}

const STEP = 1300;
/** What the wall tile plays. It begins and ends with everything closed, so the loop has no jump. */
const SHOTS: Shot[] = [
  { after: 1200, open: "session" },
  { after: 2200, open: "session", preview: "session" },
  { after: 1700, open: "session", set: ["session", "undone"] },
  { after: 2200, open: "helper" },
  { after: 1500, open: "column", set: ["helper", "kept"] },
  { after: 2000, open: "column", set: ["column", "asked"] },
  { after: 1500, open: null },
];
const REST = 2500;

/** A pretend run. `work` plays the steps first; `autoplay` then makes the choices too, and loops. */
export function useRundownDemo({ work, autoplay }: { work: boolean; autoplay: boolean }) {
  const [changes, setChanges] = useState(CHANGES);
  const [round, setRound] = useState(0);
  const [step, setStep] = useState(0);
  const [shot, setShot] = useState(0);
  const finished = !work || step >= STEPS.length;

  const mark = useCallback((id: string, status: ChangeStatus) => setChanges((all) => all.map((c) => (c.id === id ? { ...c, status } : c))), []);
  const restart = useCallback(() => {
    setChanges(CHANGES);
    setStep(0);
    setShot(0);
    setRound((n) => n + 1);
  }, []);

  useEffect(() => {
    if (finished) return;
    const timer = window.setTimeout(() => setStep(step + 1), STEP);
    return () => window.clearTimeout(timer);
  }, [finished, step]);

  useEffect(() => {
    if (!autoplay || !finished) return;
    const next = SHOTS[shot];
    const timer = window.setTimeout(() => {
      if (!next) return restart();
      if (next.set) mark(...next.set);
      setShot(shot + 1);
    }, next?.after ?? REST);
    return () => window.clearTimeout(timer);
  }, [autoplay, finished, shot, mark, restart]);

  const steps: Step[] = STEPS.map((s, i) => ({ ...s, status: finished || i < step ? "done" : i === step ? "running" : "waiting" }));
  const now = !autoplay ? undefined : shot > 0 ? SHOTS[shot - 1] : { open: null, preview: undefined };
  return { changes, steps, finished, round, mark, restart, openId: now?.open, previewId: now?.preview };
}
