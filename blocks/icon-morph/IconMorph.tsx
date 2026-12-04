"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createMorph, type Lead, type Preset } from "./engine";
import { look, toPoints, toPath } from "./svg";
import type { Icon } from "./types";

export interface IconMorphProps {
  /** The icon to show. Changing it morphs when the stroke count matches, and swaps when it does not. */
  icon: Icon;
  size?: number;
  strokeWidth?: number;
  cap?: "round" | "butt" | "square";
  line?: "solid" | "dashed" | "dotted";
  /** Slide dashes or dots along the lines. */
  march?: boolean;
  /** How solid the faded strokes are, 0 to 1. 0.5 is the designed look. */
  faded?: number;
  effect?: "mono" | "gradient";
  colors?: [string, string, string];
  /** Gradient angle in degrees. */
  angle?: number;
  /** Keep the gradient moving. */
  flow?: boolean;
  preset?: Preset;
  /** Which stroke moves first. */
  lead?: Lead;
  /** Keep moving once settled. */
  loop?: boolean;
  speed?: number;
  /** "draw" erases the old icon and draws the next one. */
  change?: "morph" | "draw";
  /** Change this number to draw the icon again. */
  replay?: number;
  trails?: boolean;
  /** Soft light around the lines, 0 to 1. */
  glow?: number;
  /** Accessible name. Leave unset when the icon is decorative. */
  label?: string;
  className?: string;
}

export const COLORS: [string, string, string] = ["#8b7ff0", "#3aa0f0", "#2fc7a1"];
const GHOSTS = 5;
const ease = (v: number) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };

export default function IconMorph(props: IconMorphProps) {
  const {
    icon, size = 24, strokeWidth = 1.5, cap = "round", line = "solid", effect = "mono",
    colors = COLORS, angle = 45, glow = 0, label, className,
  } = props;
  const gradient = useId();
  const svg = useRef<SVGSVGElement>(null);
  const latest = useRef(props);
  const [morph] = useState(() => createMorph(icon, { preset: props.preset, lead: props.lead, loop: props.loop }));
  // Server render and first paint show the finished first icon.
  const [first] = useState(() => morph.frame());
  const [count, setCount] = useState(first.length);
  if (count !== icon.strokes.length) setCount(icon.strokes.length);
  const style = look({ cap, line, angle });

  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, last = 0, seen = true, time = 0;
    let shown = latest.current.icon, replayed = latest.current.replay;
    let drawing: { phase: "off" | "on"; t: number } | null = null;
    let history: { d: string; opacity: number }[][] = [];
    const watcher = new IntersectionObserver(([entry]) => (seen = entry?.isIntersecting ?? true));
    watcher.observe(el);

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const real = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!seen) return;
      const p = latest.current, calm = still.matches, dt = real * (p.speed ?? 1);
      time += real;
      morph.configure({ preset: p.preset ?? "fluid", lead: p.lead ?? "actor", loop: (p.loop ?? true) && !calm });

      if (p.replay !== replayed) {
        replayed = p.replay;
        if (!calm) drawing = { phase: "off", t: 0 };
      }
      if (p.icon !== shown) {
        const sameCount = p.icon.strokes.length === shown.strokes.length;
        shown = p.icon;
        history = [];
        if (calm || !sameCount) { morph.snap(shown); drawing = null; }
        else if (p.change === "draw") drawing = { phase: "off", t: 0 };
        else { drawing = null; morph.to(shown); }
      }
      if (calm) morph.snap(shown);
      else morph.tick(dt);

      if (drawing) {
        drawing.t += dt;
        if (drawing.phase === "off" && drawing.t >= 0.3) {
          morph.snap(shown);
          drawing = { phase: "on", t: 0 };
        } else if (drawing.phase === "on" && drawing.t > 0.45 + shown.strokes.length * 0.09) drawing = null;
      }

      const frame = morph.frame();
      const solid = (o: number) => Math.min(1, Math.max(0.05, 1 - (1 - o) * (1 - (p.faded ?? 0.5)) * 2));
      frame.forEach((s, i) => {
        const path = el.querySelector(`path[data-s="${i}"]`);
        if (!path) return;
        let d = s.d, visible = true;
        if (drawing) {
          const k = drawing.phase === "off" ? 1 - ease(drawing.t / 0.3) : ease((drawing.t - i * 0.09) / 0.45);
          const points = toPoints(s.d), n = Math.round(k * points.length);
          visible = n > 1;
          d = toPath(points.slice(0, Math.max(2, n)));
        }
        path.setAttribute("d", d);
        path.setAttribute("opacity", visible ? solid(s.opacity).toFixed(2) : "0");
      });

      if (p.trails && !calm && !drawing) {
        history.push(frame);
        if (history.length > GHOSTS * 3) history.shift();
      } else history = [];
      el.querySelectorAll("path[data-g]").forEach((path) => {
        const [g, i] = path.getAttribute("data-g")!.split("-").map(Number) as [number, number];
        const past = history[history.length - 1 - (GHOSTS - g) * 3]?.[i];
        path.setAttribute("d", past?.d ?? "");
        path.setAttribute("opacity", past ? (solid(past.opacity) * 0.08 * (g + 1)).toFixed(2) : "0");
      });

      const dashes = look({ cap: p.cap ?? "round", line: p.line ?? "solid", angle: p.angle ?? 45 });
      el.style.strokeDashoffset = p.march && !calm && dashes.dash ? String(-((time * 4) % dashes.period)) : "0";
      const wash = el.querySelector("linearGradient");
      if (wash) {
        const shift = p.flow && !calm ? ((time * 0.35) % 1) * 2 : 0;
        wash.setAttribute("gradientTransform", `translate(${2 * dashes.x * shift} ${2 * dashes.y * shift})`);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
    };
  }, [morph]);

  const tint = effect === "gradient" ? colors[1] : "currentColor";
  const radius = Math.max(1, size / 18) * glow;
  const index = Array.from({ length: count }, (_, i) => i);

  return (
    <svg
      ref={svg} viewBox="0 0 24 24" width={size} height={size} className={className}
      fill="none" stroke={effect === "gradient" ? `url(#${gradient})` : "currentColor"}
      strokeWidth={strokeWidth} strokeLinecap={style.cap} strokeLinejoin="round" strokeDasharray={style.dash || undefined}
      style={{ overflow: "visible", filter: glow ? `drop-shadow(0 0 ${radius}px ${tint}) drop-shadow(0 0 ${radius / 3}px ${tint})` : undefined }}
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    >
      {effect === "gradient" && (
        <defs>
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" spreadMethod="reflect" x1={12 - style.x} y1={12 - style.y} x2={12 + style.x} y2={12 + style.y}>
            {colors.map((c, i) => <stop key={i} offset={i / 2} stopColor={c} />)}
          </linearGradient>
        </defs>
      )}
      {props.trails && Array.from({ length: GHOSTS }, (_, g) => index.map((i) => <path key={`${g}-${i}`} data-g={`${g}-${i}`} />))}
      {index.map((i) => <path key={i} data-s={i} d={first[i]?.d} opacity={first[i]?.opacity} />)}
    </svg>
  );
}
