"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import StatusLabel from "./StatusLabel";
import Turner from "./Turner";
import { clamp, place, step, type Glide } from "./reel";
import { STATES, STATUS, type StatusState } from "./states";
import { useClick } from "./useClick";
import "./status.css";

/** Pointer travel for one label, in px. */
const PX_PER_LABEL = 38;
const KEYS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, PageDown: 3, PageUp: -3, Home: -STATES.length, End: STATES.length };

export interface StatusReelProps {
  defaultState?: StatusState;
  /** Called when the reel passes onto a new state. */
  onChange?: (state: StatusState) => void;
  shimmer?: boolean;
  sound?: boolean;
  /** Corner radius of each label, in px. */
  radius?: number;
}

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Every state on a drum, turned by an upright dial. */
export default function StatusReel({ defaultState = "working", onChange, shimmer = true, sound = true, radius }: StatusReelProps) {
  const last = STATES.length - 1;
  const [position, setPosition] = useState(() => Math.max(0, STATES.indexOf(defaultState)));
  const glide = useRef<Glide>({ position, speed: 0, target: null });
  const drag = useRef<number | null>(null);
  const frame = useRef(0);
  const shown = useRef(Math.round(position));
  const click = useClick();
  const active = Math.round(position);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const show = (next: number) => {
    setPosition(next);
    const whole = Math.round(next);
    if (whole === shown.current) return;
    shown.current = whole;
    if (sound) click();
    const state = STATES[whole];
    if (state) onChange?.(state);
  };

  const release = () => {
    const tick = () => {
      const next = step(glide.current, last);
      glide.current = next;
      show(next.position);
      if (!next.done) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    cancelAnimationFrame(frame.current);
    glide.current = { position, speed: 0, target: null };
    drag.current = e.clientY;
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current === null) return;
    const moved = (drag.current - e.clientY) / PX_PER_LABEL;
    drag.current = e.clientY;
    glide.current = { position: clamp(glide.current.position + moved, last), speed: Math.max(-0.6, Math.min(0.6, moved)), target: null };
    show(glide.current.position);
  };

  const onPointerEnd = () => {
    if (drag.current === null) return;
    drag.current = null;
    if (still()) {
      show(Math.round(glide.current.position));
      return;
    }
    release();
  };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const by = KEYS[e.key];
    if (by === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    cancelAnimationFrame(frame.current);
    const target = clamp((glide.current.target ?? Math.round(position)) + by, last);
    glide.current = { position, speed: 0, target };
    if (still()) {
      glide.current.position = target;
      show(target);
    } else release();
  };

  const state = STATES[active] ?? "queued";

  return (
    <div className="sr-reel">
      <div className="sr-drum" aria-hidden="true">
        {STATES.map((item, i) => (
          <div key={item} className="sr-slot" data-active={i === active} style={place(i - position)}>
            <StatusLabel state={item} shimmer={shimmer} radius={radius} timerAfter={false} settle={false} announce={false} />
          </div>
        ))}
      </div>
      <Turner position={position} last={last} valueText={STATUS[state].label} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerEnd={onPointerEnd} onKeyDown={onKeyDown} />
    </div>
  );
}
