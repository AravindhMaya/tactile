import { noise3 } from "./engine";
import type { Frame, Look } from "./types";
import { TAU, blend, lightUp, pick } from "./utils";

const ROWS = 60;
const SHADES = 48;

/** Unit-sphere grid, built once. Each row holds as many dots as its circumference allows, so density is even and the poles stay clean. */
const GRID = (() => {
  const g: number[] = [];
  for (let i = 0; i < ROWS; i++) {
    const th = (Math.PI * (i + 0.5)) / ROWS;
    const cols = Math.max(5, Math.round(132 * Math.sin(th)));
    for (let j = 0; j < cols; j++) {
      const ph = (TAU * (j + (i % 2) * 0.5)) / cols;
      g.push(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
    }
  }
  return new Float32Array(g);
})();

/** A mesh of dots on a sphere. The surface ripples with the voice; dots in front are bright, those behind fade. */
export function dots(ctx: CanvasRenderingContext2D, px: number, look: Look, f: Frame) {
  const c = px / 2;
  const R = px * 0.3 * f.breath;
  const turn = f.spin * 0.4;
  const [cy, sy] = [Math.cos(turn), Math.sin(turn)];
  const [cx, sx] = [Math.cos(0.45), Math.sin(0.45)];
  const shades = Array.from({ length: SHADES }, (_, s) => pick(look.colors, (s / SHADES) * 0.8 + f.spin / TAU));
  const ripple = 0.05 + 0.6 * f.energy;

  ctx.save();
  blend(ctx, look);
  lightUp(ctx, look, px, f.energy);
  for (let n = 0; n < GRID.length / 3; n++) {
    const x = GRID[n * 3]!;
    const y = GRID[n * 3 + 1]!;
    const z = GRID[n * 3 + 2]!;
    const r = R * (1 + ripple * 0.3 * (noise3(x, y, z, f.phase) + 0.5 * noise3(x * 2.1, y * 2.1, z * 2.1, -f.phase * 1.4)));
    // Turn around the vertical axis, then tilt toward the viewer.
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    const front = (z2 + 1) / 2;
    ctx.globalAlpha = look.dark ? 0.3 + 0.7 * front * front : 0.3 + 0.7 * front;
    ctx.fillStyle = shades[Math.min(SHADES - 1, Math.floor(((y2 + 1) / 2) * SHADES))]!;
    const s = px * 0.0036 * (0.6 + 1 * front);
    ctx.fillRect(c + x1 * r - s / 2, c + y2 * r - s / 2, s, s);
  }
  ctx.restore();
}
