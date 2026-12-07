"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { PALETTE, STILL_SPREAD, announce, edgeFrame, follow, gradient, standInVoice, type EdgeTune, type VoiceState } from "./edge";
export { STATES, LABELS, type VoiceState } from "./edge";

export interface VoiceEdgeProps {
  /** Your composer. Voice Edge wraps it and never changes it. */
  children: ReactNode;
  state: VoiceState;
  /** Voice level, 0 to 1. A number, or a ref you update every frame (see useAudioLevel). Omit it for a stand-in voice. */
  level?: number | RefObject<number>;
  /** Voice is on and the person is typing: the light keeps following the voice, a little softer. */
  typing?: boolean;
  /** Pull the light in before the reply, so the end of the turn is visible. Used when `state` is "ending". */
  turnCue?: boolean;
  /** Corner radius of your composer, px. The edge follows it. */
  radius?: number;
  /** Colour scheme of the light. */
  fill?: "light" | "dark";
  /** Light colour while listening. Overrides `fill`. */
  color1?: string;
  /** Light colour while speaking. Overrides `fill`. */
  color2?: string;
  /** Strength of the soft glow, 0 to 100. */
  glow?: number;
  /** Skip the screen-reader status line, if you announce voice state yourself. */
  silent?: boolean;
  /** Draw the light. Off: the composer is wrapped but nothing is drawn. */
  enabled?: boolean;
  /** How far the light spreads, percent. */
  spread?: number;
  /** How strong the light is, percent. */
  strength?: number;
  /** How far the glow reaches, percent. */
  reach?: number;
  /** Line weight of the edge, px. */
  weight?: number;
  className?: string;
}

/**
 * A light on the edge of your composer that shows what voice is doing.
 * It only draws: state and level come in as props, and it never touches the microphone or the transcript.
 */
export default function VoiceEdge({
  children, state, level, typing = false, turnCue = true, radius = 28, fill = "light", color1, color2, glow = 100,
  silent = false, enabled = true, spread = 100, strength = 100, reach = 100, weight = 2, className = "",
}: VoiceEdgeProps) {
  const ringRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLElement>(null);
  const hazeRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const live = useRef({ state, level, typing, turnCue, glow, radius, colors: [color1 ?? PALETTE[fill].first, color2 ?? PALETTE[fill].second] as const, since: 0, enabled, tune: { spread: spread / 100, strength: strength / 100, reach: reach / 100 } as EdgeTune });
  const redraw = useRef<() => void>(() => {});

  // The loop reads these every frame, so changing a prop never restarts it.
  useEffect(() => {
    const l = live.current;
    if (l.state !== state) l.since = performance.now();
    Object.assign(l, {
      state, level, typing, turnCue, glow, radius, enabled,
      colors: [color1 ?? PALETTE[fill].first, color2 ?? PALETTE[fill].second] as const,
      tune: { spread: spread / 100, strength: strength / 100, reach: reach / 100 },
    });
    redraw.current();
  }, [state, level, typing, turnCue, glow, radius, fill, color1, color2, enabled, spread, strength, reach]);

  useEffect(() => {
    const ring = ringRef.current;
    const soft = glowRef.current;
    const haze = hazeRef.current;
    const root = rootRef.current;
    if (!ring || !soft || !haze || !root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    live.current.since = performance.now();
    let smooth = 0;
    let raf = 0;
    let visible = true;

    const draw = () => {
      const l = live.current;
      const now = performance.now();
      const given = typeof l.level === "number" ? l.level : l.level?.current;
      const raw = given ?? standInVoice(l.state, now);
      smooth = reduced ? 0 : follow(smooth, raw);
      const frame = edgeFrame({ state: l.state, level: smooth, typing: l.typing, turnCue: l.turnCue, inState: now - l.since, now, tune: l.tune });
      // Reduced motion: one still frame per state.
      if (reduced && (l.state === "listening" || l.state === "speaking")) frame.spread = STILL_SPREAD;
      if (reduced && l.state === "thinking") frame.sweep = 0;
      const think = l.colors[1];
      // The glow is quiet where the light is not, so it never forms a halo around the whole box.
      ring.style.background = gradient(frame, l.colors[0], l.colors[1], think);
      const halo = gradient(frame, l.colors[0], l.colors[1], think, 0);
      ring.style.opacity = String(l.enabled ? frame.ring : 0);
      soft.style.background = halo;
      soft.style.opacity = String(l.enabled ? Math.min(1, frame.glow.opacity * (l.glow / 100)) : 0);
      // Blur the wrapper, not the masked ring: a mask would clip the blur into a hard edge.
      haze.style.filter = `blur(${frame.glow.blur}px)`;
      // The band grows outward from the composer's edge: it is only ever seen outside it.
      soft.style.padding = `${frame.glow.pad}px`;
      soft.style.inset = `${-frame.glow.pad}px`;
      soft.style.borderRadius = `${l.radius + 2 + frame.glow.pad}px`;
      if (frame.sweep !== null) {
        ring.style.backgroundSize = soft.style.backgroundSize = "700px 100%";
        ring.style.backgroundPositionX = soft.style.backgroundPositionX = `${frame.sweep}px`;
      } else {
        ring.style.backgroundSize = soft.style.backgroundSize = "";
        ring.style.backgroundPositionX = soft.style.backgroundPositionX = "";
      }
    };
    redraw.current = draw;

    const tick = () => {
      draw();
      raf = visible && !reduced ? requestAnimationFrame(tick) : 0;
    };
    tick();

    // Stop drawing while off screen.
    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(tick);
    });
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      redraw.current = () => {};
    };
  }, []);

  const mask: CSSProperties = {
    padding: weight,
    boxSizing: "border-box",
    WebkitMask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
    WebkitMaskComposite: "xor",
    mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
    maskComposite: "exclude",
    borderRadius: radius + weight,
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {/* The glow sits behind your composer, so it only shows outside it and never washes over the text.
          This needs the composer to have its own background colour. */}
      <div ref={hazeRef} aria-hidden="true" className="pointer-events-none absolute" style={{ inset: -weight, borderRadius: radius + weight, filter: "blur(12px)" }}>
        <i ref={glowRef} className="absolute inset-0" style={{ ...mask, opacity: 0 }} />
      </div>
      <div className="relative">{children}</div>
      <div aria-hidden="true" className="pointer-events-none absolute" style={{ inset: -weight, borderRadius: radius + weight }}>
        <i ref={ringRef} className="absolute inset-0" style={mask} />
      </div>
      {!silent && <span role="status" aria-live="polite" className="sr-only">{announce(state, typing)}</span>}
    </div>
  );
}
