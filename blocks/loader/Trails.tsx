"use client";

import { useEffect, useRef } from "react";
import { newClock, runLoop } from "./canvasLoop";
import { look, toStage, type LoaderStage } from "./stage";
import { usePhase } from "./usePhase";
import { LAP_FACTOR, TAU, WORLD, dotRadius, pulsePhase, pulseWeight, toDots, toShape, toTail, trailPoints, type TrailShape } from "./trails";

export interface TrailsProps {
  shape?: TrailShape;
  /** A bright swell runs along each thread. Default: on. */
  pulse?: boolean;
  /** Number of dots, 2 to 5. */
  dots?: number;
  /** Side of the canvas in px. */
  side: number;
  /** Seconds for one loop on the shared speed scale. */
  seconds: number;
  /** Trail length as a share of one lap, 10 to 60. */
  tail?: number;
  /** Colour of the first dot and its trail. Others use the text colour. */
  lead: string;
  /** Size multiplier per dot, 0.3 to 3. Missing entries use a gentle ramp. */
  sizes?: number[];
  /** Where the wait has got to. Default: working, the steady chase. */
  stage?: LoaderStage;
  /** Draw the fading thread behind each dot. Default: on. */
  thread?: boolean;
}

const SAMPLES = 34;
const stepLook = (p: { stage: LoaderStage; from: LoaderStage; at: number }) => look(p.stage, performance.now() - p.at, p.from);
const rampSize = (i: number) => 1 + i * 0.09;

/** Dots chase each other round one 3D loop, each dragging a fading thread. Near is larger and brighter. */
export default function Trails({ shape, pulse, dots, side, seconds, tail, lead, sizes, stage, thread }: TrailsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef(newClock());
  const phase = usePhase(toStage(stage));
  const sizeKey = (sizes ?? []).join(",");

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const kind = toShape(shape);
    const glow = pulse ?? true;
    const count = toDots(dots);
    const length = toTail(tail);
    const drawThread = thread ?? true;
    // Without a thread only each dot's head is needed.
    const samples = drawThread ? SAMPLES : 1;
    const scales = sizeKey === "" ? [] : sizeKey.split(",").map(Number);

    // One lap takes `seconds` times a fixed factor, and the speed scale stays shared with the other forms.
    return runLoop(el, ctx, side, WORLD, Math.max(0.4, seconds) * LAP_FACTOR, clock.current, 0.18, () => stepLook(phase.current).rate, ({ ctx: g, width, height, unit: full, ink }, lap) => {
      const now = stepLook(phase.current);
      const unit = full * now.scale;
      const heads: { x: number; y: number; scale: number; z: number; i: number }[] = [];
      for (let i = 0; i < count; i++) {
        const colour = i === 0 ? lead : ink;
        const points = trailPoints(kind, i, count, lap, Math.min(95, length * now.tail), samples);
        const phase = pulsePhase(lap, i, count);
        for (let j = 1; drawThread && j < points.length; j++) {
          const a = points[j - 1];
          const b = points[j];
          if (!a || !b) continue;
          const fade = 1 - j / samples;
          const swell = glow ? pulseWeight(j / samples, phase) : 0;
          g.strokeStyle = colour;
          g.globalAlpha = now.alpha * Math.min(1, (fade * 0.9 + swell * 0.45) * (i === 0 ? 1 : 0.95 * b.scale));
          g.lineWidth = (0.6 + 1.4 * fade + swell * 0.6) * b.scale * unit;
          g.beginPath();
          g.moveTo(width / 2 + a.x * unit, height / 2 + a.y * unit);
          g.lineTo(width / 2 + b.x * unit, height / 2 + b.y * unit);
          g.stroke();
        }
        const head = points[0];
        if (head) heads.push({ ...head, i });
      }
      // Far dots first, so near ones sit on top.
      heads.sort((p, q) => q.z - p.z);
      for (const p of heads) {
        g.fillStyle = p.i === 0 ? lead : ink;
        g.globalAlpha = now.alpha * (p.i === 0 ? 1 : 0.4 + 0.5 * Math.min(1, p.scale));
        g.beginPath();
        g.arc(width / 2 + p.x * unit, height / 2 + p.y * unit, dotRadius(scales[p.i] ?? rampSize(p.i), p.scale) * unit, 0, TAU);
        g.fill();
      }
    });
  }, [shape, pulse, dots, side, seconds, tail, lead, sizeKey, phase, thread]);

  return <canvas ref={canvas} style={{ width: side, height: side, display: "block", color: "var(--tactile-ink)" }} />;
}
