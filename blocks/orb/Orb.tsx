"use client";

import { useEffect, useRef, useState } from "react";
import { toState } from "./motion";
import { runOrb, type OrbInput } from "./runOrb";
import { pickColors, toKind, toTheme } from "./settings";

export type { OrbState } from "./motion";
export type { OrbColors, OrbLook, OrbPattern, OrbSettings, OrbTheme } from "./settings";

export interface OrbProps extends OrbInput {
  /** Width and height in px. Shrinks to fit a narrow parent. */
  size?: number;
  /** What a screen reader hears. Defaults to the state, e.g. "Assistant listening". */
  label?: string;
  className?: string;
}

const SWELL = { idle: 0.86, listening: 0.94, thinking: 0.9, speaking: 1 };

/** The face of a voice assistant. Tell it the state and the voice level; it does the rest. */
export default function Orb(props: OrbProps) {
  const { size = 260, label, className = "" } = props;
  const state = toState(props.state);
  const theme = toTheme(props.theme);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef<OrbInput>(props);
  const running = useRef<ReturnType<typeof runOrb> | null>(null);
  const [plain, setPlain] = useState(false);

  useEffect(() => {
    latest.current = props;
    running.current?.refresh();
  });

  useEffect(() => {
    if (!canvas.current) return;
    const orb = runOrb(canvas.current, () => latest.current, () => setPlain(true));
    running.current = orb;
    return () => {
      orb.stop();
      running.current = null;
    };
  }, []);

  const shared = {
    role: "img",
    "aria-label": label ?? `Assistant ${state}`,
    "data-state": state,
    "data-look": toKind(theme, props.look, props.pattern),
    className: `block ${className}`,
    style: { width: Number.isFinite(size) ? Math.min(640, Math.max(16, size)) : 260, maxWidth: "100%", aspectRatio: "1" },
  };
  if (!plain) return <canvas ref={canvas} {...shared} />;

  // No WebGL: a plain ball in the same colours that still changes size with the state.
  const [a, b, c] = pickColors(theme, props.colors);
  return (
    <div {...shared} data-plain>
      <div
        className="size-full rounded-full transition-transform duration-500 motion-reduce:transition-none"
        style={{ background: `radial-gradient(circle at 35% 28%, ${b}, ${a} 48%, ${c})`, transform: `scale(${0.72 * SWELL[state]})` }}
      />
    </div>
  );
}
