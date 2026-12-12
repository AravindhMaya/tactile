"use client";

import { useEffect, useRef } from "react";
import { WORLD, LAP_FACTOR, TAU, dotRadius, toDots, toShape, toTail, trailPoints, type TrailShape } from "./trails";

export interface TrailsProps {
  shape?: TrailShape;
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
const rampSize = (i: number) => 1 + i * 0.09;

/** Dots chase each other round one 3D loop, each dragging a fading thread. Near is larger and brighter. */
export default function Trails({ shape, dots, side, seconds, tail, lead, sizes }: TrailsProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const start = useRef(0);
  const sizeKey = (sizes ?? []).join(",");

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const kind = toShape(shape);
    const count = toDots(dots);
    const length = toTail(tail);
    const scales = sizeKey === "" ? [] : sizeKey.split(",").map(Number);
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    el.width = Math.round(side * ratio);
    el.height = Math.round(side * ratio);
    const unit = (side * ratio) / WORLD;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (start.current === 0) start.current = performance.now();

    const paint = (lap: number) => {
      const ink = getComputedStyle(el).color;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.lineCap = "round";
      const heads: { x: number; y: number; scale: number; z: number; i: number }[] = [];
      for (let i = 0; i < count; i++) {
        const colour = i === 0 ? lead : ink;
        const points = trailPoints(kind, i, count, lap, length, SAMPLES);
        for (let j = 1; j < points.length; j++) {
          const a = points[j - 1];
          const b = points[j];
          if (!a || !b) continue;
          const fade = 1 - j / SAMPLES;
          ctx.strokeStyle = colour;
          ctx.globalAlpha = Math.min(1, fade * 0.9 * (i === 0 ? 1 : 0.95 * b.scale));
          ctx.lineWidth = (0.6 + 1.4 * fade) * b.scale * unit;
          ctx.beginPath();
          ctx.moveTo(el.width / 2 + a.x * unit, el.height / 2 + a.y * unit);
          ctx.lineTo(el.width / 2 + b.x * unit, el.height / 2 + b.y * unit);
          ctx.stroke();
        }
        const head = points[0];
        if (head) heads.push({ ...head, i });
      }
      // Far dots first, so near ones sit on top.
      heads.sort((p, q) => q.z - p.z);
      for (const p of heads) {
        ctx.fillStyle = p.i === 0 ? lead : ink;
        ctx.globalAlpha = p.i === 0 ? 1 : 0.4 + 0.5 * Math.min(1, p.scale);
        ctx.beginPath();
        ctx.arc(el.width / 2 + p.x * unit, el.height / 2 + p.y * unit, dotRadius(scales[p.i] ?? rampSize(p.i), p.scale) * unit, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    // One lap takes `seconds` times a fixed factor, and the speed scale stays shared with the other forms.
    const lapSeconds = Math.max(0.4, seconds) * LAP_FACTOR;
    if (still) {
      paint(0.18);
      return;
    }
    let frame = 0;
    let visible = true;
    const tick = (now: number) => {
      if (visible) paint(((now - start.current) / 1000 / lapSeconds) % 1);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const watcher = new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true));
    watcher.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [shape, dots, side, seconds, tail, lead, sizeKey]);

  return <canvas ref={canvas} style={{ width: side, height: side, display: "block", color: "var(--tactile-ink)" }} />;
}
