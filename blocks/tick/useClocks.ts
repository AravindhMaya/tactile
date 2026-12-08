"use client";

import { useEffect, useRef, useState } from "react";

/** Local time of day in whole seconds. 0 until mounted, so server and client agree. */
export function useClock(): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    let id = 0;
    const update = () => {
      const now = new Date();
      setSeconds(now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds());
      id = window.setTimeout(update, 1000 - now.getMilliseconds() + 5);
    };
    update();
    return () => window.clearTimeout(id);
  }, []);
  return seconds;
}

export function useStopwatch(autoStart: boolean) {
  const [running, setRunning] = useState(autoStart);
  const [seconds, setSeconds] = useState(0);
  const [round, setRound] = useState(0);
  const time = useRef({ startedAt: 0, bankedMs: 0, round: 0 });

  useEffect(() => {
    if (!running) return;
    const clock = time.current;
    const mine = clock.round;
    clock.startedAt = performance.now();
    const id = window.setInterval(() => {
      setSeconds(Math.floor((clock.bankedMs + performance.now() - clock.startedAt) / 1000));
    }, 50);
    return () => {
      window.clearInterval(id);
      // A reset starts a new round; time from the old one is dropped.
      if (clock.round === mine) clock.bankedMs += performance.now() - clock.startedAt;
    };
  }, [running, round]);

  return {
    running,
    seconds,
    toggle: () => setRunning((r) => !r),
    reset: () => {
      setRunning(false);
      setSeconds(0);
      time.current.bankedMs = 0;
      time.current.round += 1;
      setRound(time.current.round);
    },
  };
}

/** A countdown in milliseconds that keeps true time by remembering when it ends. */
export function useCountdown(initialSeconds: number, autoStart: boolean, onEnd: () => void) {
  const [setTo, setSetTo] = useState(initialSeconds);
  const [left, setLeft] = useState(initialSeconds * 1000);
  const [running, setRunning] = useState(autoStart && initialSeconds > 0);
  const endsAt = useRef(0);
  const latest = useRef({ left, onEnd });
  latest.current = { left, onEnd };

  useEffect(() => {
    if (!running) return;
    endsAt.current = performance.now() + latest.current.left;
    const id = window.setInterval(() => {
      const next = Math.max(0, endsAt.current - performance.now());
      setLeft(next);
      if (next > 0) return;
      setRunning(false);
      latest.current.onEnd();
    }, 50);
    return () => window.clearInterval(id);
  }, [running]);

  return {
    setTo,
    left,
    running,
    set(seconds: number) {
      setRunning(false);
      setSetTo(seconds);
      setLeft(seconds * 1000);
    },
    toggle() {
      if (running) {
        setLeft(Math.max(0, endsAt.current - performance.now()));
        setRunning(false);
      } else if (left > 0) {
        setRunning(true);
      } else if (setTo > 0) {
        setLeft(setTo * 1000);
        setRunning(true);
      }
    },
    reset() {
      setRunning(false);
      setLeft(setTo * 1000);
    },
  };
}
