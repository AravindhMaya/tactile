import { radial } from "./engine";
import type { Frame, Look } from "./types";
import { TAU, lightUp, sweep } from "./utils";

const AMP = 0.28;
const POINTS = 120;

/** A thick gradient ring whose outline swells with the voice. */
export function ring(ctx: CanvasRenderingContext2D, px: number, look: Look, f: Frame) {
  const c = px / 2;
  const r = px * 0.3;
  lightUp(ctx, look, px, f.energy);
  ctx.beginPath();
  for (let i = 0; i <= POINTS; i++) {
    const a = (i / POINTS) * TAU;
    const rr = r * f.breath * (1 + AMP * radial(a, f.phase, f.energy));
    if (i === 0) ctx.moveTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
    else ctx.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.lineWidth = px * look.thickness;
  ctx.strokeStyle = sweep(ctx, c, c, f.spin, look.colors);
  ctx.stroke();
}
