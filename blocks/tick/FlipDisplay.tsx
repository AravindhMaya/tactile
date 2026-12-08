"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** One whole flip, in ms: the old top falls, then the new bottom lands. */
const FLIP_MS = 360;

interface Props {
  /** Digits and colons, e.g. "05:00" or "14:03:27". */
  text: string;
  /** Accessible name, e.g. "Timer". */
  label: string;
  /** How far a flap rebounds when it lands, 0–100. */
  bounce: number;
  /** Milliseconds between one flipping column and the next, units first. */
  stagger: number;
  reducedMotion: boolean;
}

/** The split-flap board. Only numbers are ever printed. */
export default function FlipDisplay({ text, label, bounce, stagger, reducedMotion }: Props) {
  const chars = [...text];
  return (
    <div className="tick-display" data-long={chars.length > 5} role="timer" aria-label={`${label}: ${text}`}>
      <div className="tick-digits" aria-hidden="true">
        {chars.map((char, i) => {
          const fromRight = chars.length - 1 - i;
          // Keyed from the right, so a column keeps its flap when hours appear.
          return char === ":" ? (
            <span key={fromRight} className="tick-colon">
              :
            </span>
          ) : (
            <Flap
              key={fromRight}
              digit={char}
              delay={(fromRight - Math.floor(fromRight / 3)) * stagger}
              bounce={bounce}
              reducedMotion={reducedMotion}
            />
          );
        })}
      </div>
    </div>
  );
}

function Flap({ digit, delay, bounce, reducedMotion }: { digit: string; delay: number; bounce: number; reducedMotion: boolean }) {
  const [flip, setFlip] = useState({ from: digit, to: digit });
  if (flip.to !== digit) setFlip({ from: flip.to, to: digit });

  const falling = useRef<HTMLSpanElement>(null);
  const landing = useRef<HTMLSpanElement>(null);

  // Started before the browser paints, so the new number never shows early.
  useLayoutEffect(() => {
    if (flip.from === flip.to || reducedMotion) return;
    const half = FLIP_MS / 2;
    // Rebound angle after landing, always on the near side, so nothing swaps back.
    const rebound = (Math.min(100, Math.max(0, bounce)) / 100) * 28;
    const animations = [
      falling.current?.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-90deg)" }], {
        duration: half,
        delay,
        easing: "cubic-bezier(0.5, 0, 1, 0.7)",
        fill: "both",
      }),
      landing.current?.animate(
        [
          { transform: "rotateX(90deg)", easing: "cubic-bezier(0, 0.3, 0.5, 1)" },
          { transform: "rotateX(0deg)", offset: 0.6, easing: "ease-out" },
          { transform: `rotateX(${rebound}deg)`, offset: 0.8, easing: "ease-in" },
          { transform: "rotateX(0deg)" },
        ],
        { duration: half * 1.6, delay: delay + half, fill: "both" },
      ),
    ];
    return () => animations.forEach((a) => a?.cancel());
    // Only a new number starts a flip; the other settings are read as they are then.
  }, [flip]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="tick-window">
      <span className="tick-half" data-half="top"><span>{flip.to}</span></span>
      <span className="tick-half" data-half="bottom"><span>{flip.from}</span></span>
      <span ref={falling} className="tick-half" data-half="top" data-leaf="falling"><span>{flip.from}</span></span>
      <span ref={landing} className="tick-half" data-half="bottom"><span>{flip.to}</span></span>
    </div>
  );
}
