"use client";

import { useCallback, useEffect, useState } from "react";
import { CHANGES } from "./sample";
import type { ChangeStatus } from "./types";

interface Shot {
  /** How long to wait before this moment, in ms. */
  after: number;
  open?: string | null;
  preview?: string;
  set?: [id: string, status: ChangeStatus];
}

/** What the wall tile plays, once the block has opened by itself. */
const SHOTS: Shot[] = [
  { after: 3000, open: "session", preview: "session" },
  { after: 1700, open: "session", set: ["session", "undone"] },
  { after: 2200, open: "helper" },
  { after: 1500, open: "column", set: ["helper", "kept"] },
  { after: 2000, open: "column", set: ["column", "asked"] },
  { after: 1500, open: null },
];
const REST = 2500;

export function useRundownDemo(autoplay: boolean) {
  const [changes, setChanges] = useState(CHANGES);
  const [round, setRound] = useState(0);
  const [at, setAt] = useState(0);

  const mark = useCallback((id: string, status: ChangeStatus) => setChanges((all) => all.map((c) => (c.id === id ? { ...c, status } : c))), []);
  const restart = useCallback(() => {
    setChanges(CHANGES);
    setAt(0);
    setRound((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!autoplay) return;
    const next = SHOTS[at];
    const timer = window.setTimeout(() => {
      if (!next) return restart();
      if (next.set) mark(...next.set);
      setAt(at + 1);
    }, next?.after ?? REST);
    return () => window.clearTimeout(timer);
  }, [autoplay, at, mark, restart]);

  const shot = autoplay && at > 0 ? SHOTS[at - 1] : undefined;
  return { changes, round, mark, restart, openId: shot?.open, previewId: shot?.preview, done: changes.every((c) => c.status !== "review") };
}
