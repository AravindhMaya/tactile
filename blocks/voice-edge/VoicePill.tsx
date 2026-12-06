"use client";

import { useRef, type RefObject } from "react";
import type { VoiceState } from "./edge";
import { pillBar, pillFrame } from "./effects";
import { useFrame } from "./useVoiceLevel";

interface Props {
  state: VoiceState;
  level: RefObject<number>;
  /** Light colour while listening, and while speaking and thinking. */
  colors: readonly [string, string];
  swell: number;
  breath: number;
  /** Off: a plain mic button that only toggles voice. */
  animated: boolean;
  voiceOn: boolean;
  /** Width and height, px. */
  size?: number;
  /** Pulse until first used. */
  hint?: boolean;
  onClick: () => void;
}

/** The mic pill inside the composer. It breathes while idle, swells with your voice, and its icon says what voice is doing. */
export default function VoicePill({ state, level, colors, swell, breath, animated, voiceOn, hint = false, size = 44, onClick }: Props) {
  const btn = useRef<HTMLButtonElement>(null);
  const mic = useRef<SVGGElement>(null);
  const bars = useRef<SVGGElement>(null);
  const dots = useRef<SVGGElement>(null);
  const speaker = useRef<SVGGElement>(null);
  const wave = useRef<SVGPathElement>(null);
  const wave2 = useRef<SVGPathElement>(null);

  useFrame((now) => {
    const b = btn.current;
    if (!b) return;
    const lv = level.current;
    const f = pillFrame(animated ? state : "idle", lv, now, swell, breath);
    const frame = animated ? f : { ...f, scale: 1 };
    const show = (el: SVGGElement | null, on: boolean) => el?.setAttribute("display", on ? "block" : "none");
    show(mic.current, frame.icon === "mic");
    show(bars.current, frame.icon === "bars");
    show(dots.current, frame.icon === "dots");
    show(speaker.current, frame.icon === "speaker");
    b.style.transform = `scale(${frame.scale.toFixed(3)})`;
    if (frame.tone === "ink") {
      b.style.background = "var(--s-ink)";
      b.style.color = "var(--s-page)";
      b.style.boxShadow = "none";
    } else if (frame.tone === "soft") {
      b.style.background = `color-mix(in srgb, ${colors[1]} 28%, var(--s-card))`;
      b.style.color = "var(--s-ink)";
      b.style.boxShadow = "inset 0 0 0 1px var(--s-line)";
    } else {
      b.style.background = frame.tone === "first" ? colors[0] : colors[1];
      b.style.color = "var(--s-page)";
      b.style.boxShadow = "none";
    }
    if (frame.icon === "bars") {
      Array.from(bars.current?.children ?? []).forEach((rect, k) => {
        const h = pillBar(k, lv, now);
        rect.setAttribute("height", h.toFixed(1));
        rect.setAttribute("y", (12 - h / 2).toFixed(1));
      });
    }
    if (frame.icon === "dots") {
      Array.from(dots.current?.children ?? []).forEach((dot, k) => dot.setAttribute("cy", (12 - 4 * Math.max(0, Math.sin(now * 0.0052 - k * 0.7))).toFixed(1)));
    }
    if (frame.icon === "speaker") {
      wave.current?.setAttribute("opacity", (0.4 + lv * 0.6).toFixed(2));
      wave2.current?.setAttribute("opacity", Math.max(0.12, (lv - 0.25) * 1.4).toFixed(2));
    }
  });

  return (
    <button
      ref={btn}
      type="button"
      onClick={onClick}
      aria-pressed={voiceOn}
      aria-label={voiceOn ? "End voice" : "Start voice"}
      style={{ width: size, height: size }}
      className="relative grid shrink-0 cursor-pointer place-items-center rounded-full outline-offset-2 outline-(--s-ink) focus-visible:outline-2"
    >
      {hint && !voiceOn && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full border-2 border-(--s-ink) motion-safe:animate-ping" />}
      <svg width={Math.round(size * 0.55)} height={Math.round(size * 0.55)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
        <g ref={mic}>
          <rect x="9" y="3" width="6" height="12" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </g>
        <g ref={bars} display="none" stroke="none" fill="currentColor">
          {[0, 1, 2, 3].map((k) => <rect key={k} x={3 + k * 5} y={10} width={3} height={4} rx={1.5} />)}
        </g>
        <g ref={dots} display="none" stroke="none" fill="currentColor">
          {[5.5, 12, 18.5].map((x) => <circle key={x} cx={x} cy={12} r={2} />)}
        </g>
        <g ref={speaker} display="none">
          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none" />
          <path ref={wave} d="M16 9a4 4 0 0 1 0 6" />
          <path ref={wave2} d="M18.5 6.5a8 8 0 0 1 0 11" />
        </g>
      </svg>
    </button>
  );
}
