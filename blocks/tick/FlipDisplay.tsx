"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState } from "react";

/** Time a single flip takes to look settled, in seconds. */
const FLIP_DURATION = 0.32;

interface Props {
  /** Whole seconds to show, up to 99:59. */
  seconds: number;
  /** 0–100. */
  bounce: number;
  /** Milliseconds between one flipping column and the next, units first. */
  stagger: number;
  reducedMotion: boolean;
}

export function formatTime(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The MM:SS split-flap board. Only numbers are ever printed. */
export default function FlipDisplay({ seconds, bounce, stagger, reducedMotion }: Props) {
  const text = formatTime(seconds);
  const springBounce = 0.7 * Math.pow(Math.min(100, Math.max(0, bounce)) / 100, 0.8);
  const column = (index: number, rank: number, base = 10) => (
    <Digit digit={Number(text[index])} base={base} delay={rank * stagger} bounce={springBounce} reducedMotion={reducedMotion} />
  );

  return (
    <div className="tick-display" role="timer" aria-label={`Timer: ${text}`}>
      <div className="tick-digits" aria-hidden="true">
        {column(0, 3)}
        {column(1, 2)}
        <span className="tick-colon">:</span>
        {column(3, 1, 6)}
        {column(4, 0)}
      </div>
    </div>
  );
}

function Digit({ digit, base, delay, bounce, reducedMotion }: { digit: number; base: number; delay: number; bounce: number; reducedMotion: boolean }) {
  // `position` only counts steps; the number shown is position mod base. It takes the shorter way round.
  const position = useMotionValue(digit);
  const target = useRef(digit);

  useEffect(() => {
    let by = (((digit - target.current) % base) + base) % base;
    if (by === 0) return;
    if (by > base / 2) by -= base;
    target.current += by;
    if (reducedMotion) {
      position.jump(target.current);
      return;
    }
    animate(position, target.current, { type: "spring", bounce, visualDuration: FLIP_DURATION, delay: delay / 1000 });
    // Only a new digit starts a flip; the other settings are read as they are then.
  }, [digit]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="tick-window">
      <Flap base={base} shown={position} />
    </div>
  );
}

/**
 * A split-flap. `shown` is continuous: its whole part picks the number, its fraction is how far
 * the leaf has fallen.
 */
function Flap({ base, shown }: { base: number; shown: MotionValue<number> }) {
  const [step, setStep] = useState(() => Math.floor(shown.get()));
  useMotionValueEvent(shown, "change", (p) => setStep(Math.floor(p)));
  const fall = useTransform(shown, (p) => p - Math.floor(p));
  const upper = useTransform(fall, (f) => `rotateX(${-Math.min(f, 0.5) * 180}deg)`);
  const lower = useTransform(fall, (f) => `rotateX(${(1 - Math.max(f, 0.5)) * 180}deg)`);
  const now = ((step % base) + base) % base;
  const next = (now + 1) % base;
  return (
    <>
      <span className="tick-half" data-half="top"><span>{next}</span></span>
      <span className="tick-half" data-half="bottom"><span>{now}</span></span>
      <motion.span className="tick-half" data-half="top" style={{ transform: upper }}><span>{now}</span></motion.span>
      <motion.span className="tick-half" data-half="bottom" style={{ transform: lower }}><span>{next}</span></motion.span>
    </>
  );
}
