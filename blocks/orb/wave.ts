import { wave as shape } from "./engine";
import type { Frame, Look } from "./types";
import { blend, disc, lightUp, pick, rgba, sweep } from "./utils";

const LAYERS = 30;
const STEPS = 72;

/** A glass sphere with a curtain of voice waves inside. Layers fan out in depth; the middle line is the sharpest. */
export function wave(ctx: CanvasRenderingContext2D, px: number, look: Look, f: Frame) {
  const c = px / 2;
  const R = px * 0.33 * f.breath;
  const [a, b] = look.colors;

  const body = ctx.createRadialGradient(c, c, R * 0.3, c, c, R);
  body.addColorStop(0, rgba(a, 0));
  body.addColorStop(0.85, rgba(a, look.dark ? 0.1 : 0.06));
  body.addColorStop(1, rgba(b, look.dark ? 0.3 : 0.18));
  ctx.fillStyle = body;
  disc(ctx, c, c, R);
  ctx.fill();

  ctx.save();
  disc(ctx, c, c, R * 0.985);
  ctx.clip();
  blend(ctx, look);
  lightUp(ctx, look, px, f.energy);
  const lift = R * (0.1 + 0.8 * f.energy);
  for (let l = 0; l < LAYERS; l++) {
    const z = (l / (LAYERS - 1)) * 2 - 1;
    const centre = 1 - Math.abs(z);
    ctx.beginPath();
    for (let i = 0; i <= STEPS; i++) {
      const x = (i / STEPS) * 2 - 1;
      const y = c + z * R * 0.1 - shape(x, z, f.phase) * lift * (0.3 + 0.7 * centre);
      if (i === 0) ctx.moveTo(c + x * R, y);
      else ctx.lineTo(c + x * R, y);
    }
    ctx.lineWidth = px * (0.002 + 0.003 * centre * centre);
    ctx.strokeStyle = rgba(pick(look.colors, 0.15 + 0.6 * (l / LAYERS) + f.spin / (2 * Math.PI)), 0.12 + 0.7 * centre * centre);
    ctx.stroke();
  }
  ctx.restore();

  ctx.lineWidth = px * 0.005;
  ctx.strokeStyle = sweep(ctx, c, c, f.spin, look.colors);
  disc(ctx, c, c, R);
  ctx.stroke();
}
