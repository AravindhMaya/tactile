"use client";

import { animate } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { MAX_MINUTES, clampMinutes, step, type Glide } from "./turner";

const WIDTH = 260;
const RADIUS = 230;
/** Radians between neighbouring minutes. */
const SPREAD = 0.045;
/** Pointer travel for one minute, in px. */
const PX_PER_MINUTE = 10;
const KEYS: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5, Home: -MAX_MINUTES, End: MAX_MINUTES };

interface Props {
  /** Time on the board, in minutes. */
  minutes: number;
  /** Called with a whole number of minutes when the user turns the dial. */
  onTurn: (minutes: number) => void;
  /** Rock the dial gently to show it turns. */
  hint: boolean;
  reducedMotion: boolean;
}

/** The top of a large hidden dial. Drag or flick it; it settles on a whole minute. */
export default function ArcTurner({ minutes, onTurn, hint, reducedMotion }: Props) {
  const [turning, setTurning] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const [rock, setRock] = useState(0);
  const glide = useRef<Glide>({ position: minutes, speed: 0, target: null });
  const drag = useRef<{ x: number; at: number } | null>(null);
  const frame = useRef(0);
  const sent = useRef(minutes);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    if (!hint || touched || reducedMotion) return;
    const controls = animate(0, [0, 2, -1, 0], { duration: 1.8, repeat: Infinity, repeatDelay: 1.6, onUpdate: setRock });
    return () => {
      controls.stop();
      setRock(0);
    };
  }, [hint, touched, reducedMotion]);

  const show = (position: number) => {
    setTurning(position);
    const whole = Math.round(position);
    if (whole !== sent.current) {
      sent.current = whole;
      onTurn(whole);
    }
  };

  const grab = () => {
    cancelAnimationFrame(frame.current);
    setTouched(true);
    const from = turning ?? minutes;
    glide.current = { position: from, speed: 0, target: null };
    sent.current = Math.ceil(minutes);
  };

  const release = () => {
    const tick = () => {
      const next = step(glide.current);
      glide.current = next;
      show(next.position);
      if (next.done) setTurning(null);
      else frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab();
    drag.current = { x: e.clientX, at: e.timeStamp };
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const moved = (d.x - e.clientX) / PX_PER_MINUTE;
    drag.current = { x: e.clientX, at: e.timeStamp };
    const position = clampMinutes(glide.current.position + moved);
    glide.current = { position, speed: reducedMotion ? 0 : Math.max(-2.5, Math.min(2.5, moved)), target: null };
    show(position);
  };

  const onPointerEnd = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    // A pause before letting go is not a flick.
    if (e.timeStamp - d.at > 60) glide.current.speed = 0;
    release();
  };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const by = KEYS[e.key];
    if (by === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const from = glide.current.target !== null && turning !== null ? glide.current.target : Math.round(minutes);
    grab();
    const target = clampMinutes(from + by);
    if (reducedMotion) {
      sent.current = target;
      setTurning(null);
      onTurn(target);
      return;
    }
    glide.current.target = target;
    release();
  };

  const position = (turning ?? minutes) + rock;
  const first = Math.round(position) - 14;
  const point = (angle: number, r: number) => [WIDTH / 2 + r * Math.sin(angle), 12 + RADIUS - r * Math.cos(angle)] as const;

  return (
    <svg
      width={WIDTH}
      height={72}
      viewBox={`0 0 ${WIDTH} 72`}
      className="tick-turner"
      role="slider"
      tabIndex={0}
      aria-label="Minutes"
      aria-valuemin={0}
      aria-valuemax={MAX_MINUTES}
      aria-valuenow={Math.ceil(minutes)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onKeyDown={onKeyDown}
    >
      {Array.from({ length: 29 }, (_, i) => {
        const m = first + i;
        if (m < 0 || m > MAX_MINUTES) return null;
        const angle = (m - position) * SPREAD;
        const opacity = Math.max(0, 1 - Math.abs(angle) / 0.6);
        const major = m % 5 === 0;
        const [x1, y1] = point(angle, RADIUS);
        const [x2, y2] = point(angle, RADIUS - (major ? 11 : 6));
        const [tx, ty] = point(angle, RADIUS - 27);
        return (
          <g key={m} opacity={opacity}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" />
            {major && (
              <text x={tx} y={ty + 4} textAnchor="middle" fontSize={11} fill="var(--tactile-muted)">
                {m}
              </text>
            )}
          </g>
        );
      })}
      <line x1={WIDTH / 2} x2={WIDTH / 2} y1={2} y2={24} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
    </svg>
  );
}
