"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createMorph, type Lead, type Preset } from "./engine.ts";
import type { Icon } from "./types.ts";

export interface IconMorphProps {
  /** The icon to show. Changing it morphs when the stroke count matches, and swaps when it does not. */
  icon: Icon;
  size?: number;
  strokeWidth?: number;
  preset?: Preset;
  /** Which stroke moves first. */
  lead?: Lead;
  /** Keep moving once settled. */
  loop?: boolean;
  /** "gradient" paints one wash across the whole icon. */
  effect?: "mono" | "gradient";
  /** Accessible name. Leave unset when the icon is decorative. */
  label?: string;
  className?: string;
}

export default function IconMorph({
  icon, size = 24, strokeWidth = 1.5, preset = "fluid", lead = "actor", loop = true, effect = "mono", label, className,
}: IconMorphProps) {
  const gradient = useId();
  const svg = useRef<SVGSVGElement>(null);
  const latest = useRef({ icon, preset, lead, loop });
  const [morph] = useState(() => createMorph(icon, { preset, lead, loop }));
  // Server render and first paint show the finished first icon.
  const [first] = useState(() => morph.frame());
  const [count, setCount] = useState(first.length);
  if (count !== icon.strokes.length) setCount(icon.strokes.length);

  useEffect(() => {
    latest.current = { icon, preset, lead, loop };
  }, [icon, preset, lead, loop]);

  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, last = 0, seen = true;
    const watcher = new IntersectionObserver(([entry]) => (seen = entry?.isIntersecting ?? true));
    watcher.observe(el);
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      if (!seen) return;
      const { icon, preset, lead, loop } = latest.current;
      morph.configure({ preset, lead, loop: loop && !still.matches });
      if (still.matches) morph.snap(icon);
      else {
        morph.to(icon);
        morph.tick(dt);
      }
      const paths = el.querySelectorAll("path");
      morph.frame().forEach((s, i) => {
        paths[i]?.setAttribute("d", s.d);
        paths[i]?.setAttribute("opacity", s.opacity.toFixed(2));
      });
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      watcher.disconnect();
    };
  }, [morph]);

  return (
    <svg
      ref={svg} viewBox="0 0 24 24" width={size} height={size} className={className}
      fill="none" stroke={effect === "gradient" ? `url(#${gradient})` : "currentColor"} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    >
      {effect === "gradient" && (
        <defs>
          <linearGradient id={gradient} gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
            <stop offset="0" stopColor="#8b7ff0" />
            <stop offset=".5" stopColor="#3aa0f0" />
            <stop offset="1" stopColor="#2fc7a1" />
          </linearGradient>
        </defs>
      )}
      {Array.from({ length: count }, (_, i) => <path key={i} d={first[i]?.d} opacity={first[i]?.opacity} />)}
    </svg>
  );
}
