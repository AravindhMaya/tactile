"use client";

import { useEffect, useRef } from "react";
import { runLoop } from "./canvasLoop";
import { LAP_FACTOR, TAU, TURNS_PER_LAP, WORLD, dotRadius, easedTurns, pulsePhase, pulseWeight, toDots, toMotion, toShape, toTail, trailPoints, type TrailMotion, type TrailShape } from "./trails";

export interface TrailsProps {
  shape?: TrailShape;
  /** chase: a steady circle. tumble: the loop also turns a quarter at a time and glides between. */
  motion?: TrailMotion;
  /** A bright swell runs along each thread, faster while the loop turns. Default: on. */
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
}

const SAMPLES = 34;
/** A turning thread bends fast, so it needs more points to stay a smooth curve. */
const TUMBLE_SAMPLES = 90;
const rampSize = (i: number) => 1 + i * 0.09;

/** Dots chase each other round one 3D loop, each dragging a fading thread. Near is larger and brighter. */
export default function Trails({ shape, motion, pulse, dots, side, seconds, tail, lead, sizes }: TrailsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const started = useRef(0);
  const sizeKey = (sizes ?? []).join(",");

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const kind = toShape(shape);
    const move = toMotion(motion);
    const glow = pulse ?? true;
    const count = toDots(dots);
    const length = toTail(tail);
    const samples = move === "tumble" ? TUMBLE_SAMPLES : SAMPLES;
    const scales = sizeKey === "" ? [] : sizeKey.split(",").map(Number);

    // One lap takes `seconds` times a fixed factor, and the speed scale stays shared with the other forms.
    return runLoop(el, ctx, side, WORLD, Math.max(0.4, seconds) * LAP_FACTOR, started, 0.18, ({ ctx: g, width, height, unit, ink }, lap) => {
      const turns = move === "tumble" ? easedTurns(lap * TURNS_PER_LAP) : 0;
      const heads: { x: number; y: number; scale: number; z: number; i: number }[] = [];
      for (let i = 0; i < count; i++) {
        const colour = i === 0 ? lead : ink;
        const points = trailPoints(kind, i, count, lap, length, samples, move);
        const phase = pulsePhase(lap, turns, i, count);
        for (let j = 1; j < points.length; j++) {
          const a = points[j - 1];
          const b = points[j];
          if (!a || !b) continue;
          const fade = 1 - j / samples;
          const swell = glow ? pulseWeight(j / samples, phase) : 0;
          g.strokeStyle = colour;
          g.globalAlpha = Math.min(1, (fade * 0.9 + swell * 0.45) * (i === 0 ? 1 : 0.95 * b.scale));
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
        g.globalAlpha = p.i === 0 ? 1 : 0.4 + 0.5 * Math.min(1, p.scale);
        g.beginPath();
        g.arc(width / 2 + p.x * unit, height / 2 + p.y * unit, dotRadius(scales[p.i] ?? rampSize(p.i), p.scale) * unit, 0, TAU);
        g.fill();
      }
    });
  }, [shape, motion, pulse, dots, side, seconds, tail, lead, sizeKey]);

  return <canvas ref={canvas} style={{ width: side, height: side, display: "block", color: "var(--tactile-ink)" }} />;
}
