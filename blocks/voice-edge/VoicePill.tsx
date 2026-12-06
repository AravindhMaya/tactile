"use client";

import { useRef, type RefObject } from "react";
import { type VoiceState } from "./edge";
import { pillBar, pillFrame } from "./effects";
import { useFrame } from "./useVoiceLevel";

interface Props {
  state: VoiceState;
  level: RefObject<number>;
  /** Light colour while listening, and while speaking and thinking. */
  colors: readonly [string, string];
  /** Text colour on a filled pill. */
  on: string;
  swell: number;
  breath: number;
  onClick: () => void;
}

/** The voice button while voice is on: it swells with your voice and its icon says what voice is doing. */
export default function VoicePill({ state, level, colors, on, swell, breath, onClick }: Props) {
  const btn = useRef<HTMLButtonElement>(null);
  const bars = useRef<SVGGElement>(null);
  const dots = useRef<SVGGElement>(null);
  const speaker = useRef<SVGGElement>(null);
  const wave = useRef<SVGPathElement>(null);

  useFrame((now) => {
    const b = btn.current;
    if (!b) return;
    const lv = level.current;
    const f = pillFrame(state, lv, now, swell, breath);
    const tone = state === "speaking" || state === "thinking" ? colors[1] : colors[0];
    b.style.transform = `scale(${f.scale.toFixed(3)})`;
    b.style.background = f.filled ? tone : `color-mix(in srgb, ${tone} 28%, transparent)`;
    b.style.color = f.filled ? on : "currentColor";
    bars.current?.setAttribute("display", f.icon === "bars" ? "block" : "none");
    dots.current?.setAttribute("display", f.icon === "dots" ? "block" : "none");
    speaker.current?.setAttribute("display", f.icon === "speaker" ? "block" : "none");
    if (f.icon === "bars") {
      Array.from(bars.current?.children ?? []).forEach((rect, k) => {
        const h = pillBar(k, lv, now);
        rect.setAttribute("height", h.toFixed(1));
        rect.setAttribute("y", (12 - h / 2).toFixed(1));
      });
    }
    if (f.icon === "dots") {
      Array.from(dots.current?.children ?? []).forEach((dot, k) => dot.setAttribute("cy", (12 - 3 * Math.max(0, Math.sin(now * 0.006 - k * 0.7))).toFixed(1)));
    }
    if (f.icon === "speaker") wave.current?.setAttribute("opacity", (0.4 + lv * 0.6).toFixed(2));
  });

  return (
    <button
      ref={btn}
      type="button"
      onClick={onClick}
      aria-pressed
      aria-label="End voice"
      className="mx-0.5 grid size-8 cursor-pointer place-items-center rounded-full text-(--s-ink) outline-offset-2 outline-(--s-ink) focus-visible:outline-2"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <g ref={bars}>
          {[0, 1, 2, 3].map((k) => <rect key={k} x={3 + k * 5} y={10} width={3} height={4} rx={1.5} />)}
        </g>
        <g ref={dots} display="none">
          {[5.5, 12, 18.5].map((x) => <circle key={x} cx={x} cy={12} r={2} />)}
        </g>
        <g ref={speaker} display="none">
          <path d="M4 9v6h4l5 4V5L8 9H4z" />
          <path ref={wave} d="M16 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
        </g>
      </svg>
    </button>
  );
}
