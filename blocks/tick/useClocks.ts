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
