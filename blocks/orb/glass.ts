import type { Frame, Look } from "./types";
import { TAU, disc, pick, rgba, sweep } from "./utils";

const RIBBONS = 11;
const STEPS = 96;

/** A clear bubble. Silky ribbons trace its rim and fold inward as the voice rises. */
export function glass(ctx: CanvasRenderingContext2D, px: number, look: Look, f: Frame) {
  const c = px / 2;
  const R = px * 0.34 * f.breath * (1 + 0.04 * f.energy);
  const [a, b] = look.colors;

  const body = ctx.createRadialGradient(c, c, R * 0.3, c, c, R);
  body.addColorStop(0, rgba(a, 0));
  body.addColorStop(0.8, rgba(a, look.dark ? 0.1 : 0.07));
  body.addColorStop(1, rgba(b, look.dark ? 0.32 : 0.2));
  ctx.fillStyle = body;
  disc(ctx, c, c, R);
  ctx.fill();

  ctx.save();
  // The ribbons: each one hugs the rim, then dips inward on its own rhythm.
  for (let k = 0; k < RIBBONS; k++) {
    const lobes = 2 + (k % 4);
    const depth = (0.08 + 0.3 * f.energy) * (0.4 + 0.6 * ((k * 0.37) % 1));
    const slide = f.phase * (0.5 + 0.18 * k) * (k % 2 ? -1 : 1);
    ctx.beginPath();
    for (let i = 0; i <= STEPS; i++) {
      const t = (i / STEPS) * TAU;
      const dip = 0.5 + 0.5 * Math.sin(t * lobes + slide + k * 1.9);
      const r = R * (1 - depth * dip * dip - 0.012 * (k % 5));
      if (i === 0) ctx.moveTo(c + Math.cos(t) * r, c + Math.sin(t) * r);
      else ctx.lineTo(c + Math.cos(t) * r, c + Math.sin(t) * r);
    }
    ctx.closePath();
    const tint = pick(look.colors, k / RIBBONS + f.spin / TAU);
    ctx.lineWidth = px * 0.012;
    ctx.strokeStyle = rgba(tint, 0.08);
    ctx.stroke();
    ctx.lineWidth = px * (0.0015 + 0.0015 * (k % 3));
    ctx.strokeStyle = rgba(tint, 0.7);
    ctx.stroke();
  }
  // Two veils drift across the inside.
  for (let v = 0; v < 2; v++) {
    const s = f.phase * 0.4 * (v ? -1 : 1) + v * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(s) * R * 0.97, c + Math.sin(s) * R * 0.97);
    ctx.bezierCurveTo(c + Math.cos(s + 1.2) * R * 0.2, c + Math.sin(s + 1.2) * R * 0.5, c + Math.cos(s + 2.2) * R * 0.3, c - Math.sin(s) * R * 0.3, c + Math.cos(s + 3.3) * R * 0.97, c + Math.sin(s + 3.3) * R * 0.97);
    ctx.lineWidth = px * 0.003;
    ctx.strokeStyle = rgba(pick(look.colors, 0.3 + v * 0.4 + f.spin / TAU), 0.5);
    ctx.stroke();
  }
  ctx.restore();

  // The rim itself, a thin bright line sweeping through the colours.
  ctx.lineWidth = px * 0.006;
  ctx.strokeStyle = sweep(ctx, c, c, f.spin, look.colors);
  disc(ctx, c, c, R);
  ctx.stroke();
}
