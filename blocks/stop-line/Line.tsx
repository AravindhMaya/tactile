"use client";

import { useRef, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { nearest, ROW, shift } from "./logic";
import { GLIDE, TURN } from "./styles";

/** Less than this is a tap, not a drag. */
const SLOP = 4;

interface Props {
  ref: Ref<HTMLDivElement>;
  /** Steps above the line. */
  place: number;
  places: number[];
  label: string;
  top: number;
  waiting: boolean;
  dragging: boolean;
  grip: "always" | "hover";
  /** The place it would land if let go now; null when the drag is given up. */
  onAim: (place: number | null) => void;
  onMove: (place: number) => void;
  onTap: () => void;
}

/** The line and its grip. The whole row can be grabbed, not only the dots. */
export function Line({ ref, place, places, label, top, waiting, dragging, grip, onAim, onMove, onTap }: Props) {
  const inner = useRef<HTMLDivElement>(null);
  // The pull changes every frame, so it is written straight to the element.
  const pull = useRef<{ from: number; at: number; moved: boolean } | null>(null);

  const lean = (px: number) => inner.current?.style.setProperty("transform", px ? `translateY(${px}px)` : "");
  const end = (drop: boolean) => {
    const last = pull.current;
    pull.current = null;
    lean(0);
    onAim(null);
    if (!drop || !last) return;
    if (last.moved) onMove(last.at);
    else onTap();
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pull.current = { from: e.clientY, at: place, moved: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const now = pull.current;
    if (!now) return;
    const by = e.clientY - now.from;
    if (!now.moved && Math.abs(by) < SLOP) return;
    const first = places[0] ?? place;
    const position = Math.min(places.at(-1) ?? place, Math.max(first, place + by / ROW));
    now.moved = true;
    now.at = nearest(places, position);
    lean((position - place) * ROW);
    onAim(now.at);
  };
  const key = (e: KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowRight: 1, End: places.length, ArrowUp: -1, ArrowLeft: -1, Home: -places.length }[e.key];
    if (by) {
      e.preventDefault();
      onMove(shift(places, place, by));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onTap();
    } else if (e.key === "Escape") end(false);
  };

  return (
    <div className={`absolute inset-x-0 top-0 z-10 transition-transform ${GLIDE}`} style={{ transform: `translateY(${top}px)` }}>
      <div
        ref={(el) => {
          inner.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        role="slider"
        tabIndex={0}
        aria-label="Where the agent stops"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={places.length - 1}
        aria-valuenow={Math.max(0, places.indexOf(place))}
        aria-valuetext={label}
        data-line
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => end(true)}
        onPointerCancel={() => end(false)}
        onKeyDown={key}
        style={waiting ? { color: TURN } : undefined}
        className={`group/line flex h-11 touch-none items-center gap-2.5 rounded-[12px] pr-2.5 pl-4 -outline-offset-2 outline-(--s-ink) select-none focus-visible:outline-2 ${
          dragging ? "cursor-grabbing bg-(--s-soft) shadow-[0_6px_18px_light-dark(rgba(0,0,0,0.12),rgba(0,0,0,0.45))]" : `cursor-grab transition-[transform,background-color] hover:bg-(--s-soft) ${GLIDE}`
        }`}
      >
        <span className={`truncate text-[13px] ${waiting ? "font-semibold" : "font-medium text-current/70"}`}>{label}</span>
        <span aria-hidden="true" className={`h-px min-w-4 flex-1 bg-current ${waiting ? "" : "opacity-35"}`} />
        <svg
          aria-hidden="true"
          viewBox="0 0 20 24"
          fill="currentColor"
          className={`h-6 w-5 shrink-0 transition-opacity motion-reduce:transition-none ${
            waiting || dragging ? "" : grip === "hover" ? "opacity-0 group-hover/line:opacity-100 group-focus-visible/line:opacity-100 [@media(hover:none)]:opacity-60" : "opacity-55 group-hover/line:opacity-100"
          }`}
        >
          {[6, 12, 18].flatMap((y) => [7, 13].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" />))}
        </svg>
      </div>
    </div>
  );
}
