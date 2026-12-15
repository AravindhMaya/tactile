"use client";

import { useEffect, useRef } from "react";
import { newClock, runLoop } from "./canvasLoop";
import { look, toStage, type LoaderStage } from "./stage";
import { usePhase } from "./usePhase";
import { LAP_FACTOR, TAU, WORLD, dotRadius, project, toDots } from "./trails";
import { tetherPoints, toSwing, type TetherSwing } from "./tether";

export interface TetherProps {
  swing?: TetherSwing;
  /** Number of dots, 2 to 5. */
  dots?: number;
  /** Side of the canvas in px. */
  side: number;
  /** Seconds for one loop on the shared speed scale. */
  seconds: number;
  /** Colour of the first dot and its thread. Others use the text colour. */
  lead: string;
  /** Size multiplier per dot, 0.3 to 3. Missing entries use a gentle ramp. */
  sizes?: number[];
  /** Where the wait has got to. Default: working, the steady swing. */
  stage?: LoaderStage;
}

const stepLook = (p: { stage: LoaderStage; from: LoaderStage; at: number }) => look(p.stage, performance.now() - p.at, p.from);
const rampSize = (i: number) => 1 + i * 0.09;

/** Dots hang on thin threads from a still hollow centre, and swing round it in 3D. Near is larger and brighter. */
export default function Tether({ swing, dots, side, seconds, lead, sizes, stage }: TetherProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef(newClock());
  const phase = usePhase(toStage(stage));
  const sizeKey = (sizes ?? []).join(",");

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const kind = toSwing(swing);
    const count = toDots(dots);
    const scales = sizeKey === "" ? [] : sizeKey.split(",").map(Number);
    return runLoop(el, ctx, side, WORLD, Math.max(0.4, seconds) * LAP_FACTOR, clock.current, 0.18, () => stepLook(phase.current).rate, ({ ctx: g, width, height, unit: full, ink }, lap) => {
      const now = stepLook(phase.current);
      const unit = full * now.scale;
      const cx = width / 2;
      const cy = height / 2;
      const heads = tetherPoints(kind, count, lap).map((p, i) => ({ ...project(p), i }));
      for (const p of heads) {
        g.strokeStyle = p.i === 0 ? lead : ink;
        g.globalAlpha = now.alpha * (0.28 + 0.55 * Math.min(1, p.scale * 0.85));
        g.lineWidth = 0.9 * unit;
        g.beginPath();
        g.moveTo(cx, cy);
        g.lineTo(cx + p.x * unit, cy + p.y * unit);
        g.stroke();
      }
      // The centre is a hollow ring that never moves.
      g.strokeStyle = ink;
      g.globalAlpha = now.alpha * 0.75;
      g.lineWidth = 1 * unit;
      g.beginPath();
      g.arc(cx, cy, 3.2 * unit, 0, TAU);
      g.stroke();
      heads.sort((a, b) => b.z - a.z);
      for (const p of heads) {
        g.fillStyle = p.i === 0 ? lead : ink;
        g.globalAlpha = now.alpha * (0.4 + 0.5 * Math.min(1, p.scale));
        g.beginPath();
        g.arc(cx + p.x * unit, cy + p.y * unit, dotRadius(scales[p.i] ?? rampSize(p.i), p.scale) * unit, 0, TAU);
        g.fill();
      }
    });
  }, [swing, dots, side, seconds, lead, sizeKey, phase]);

  return <canvas ref={canvas} style={{ width: side, height: side, display: "block", color: "var(--tactile-ink)" }} />;
}
