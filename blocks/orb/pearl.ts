import { radial } from "./engine";
import type { Frame, Look } from "./types";
import { TAU, lightUp, pick, rgba } from "./utils";

const STEPS = 96;

/** A soft pearl sphere. Colour pools and a bright fold slide across it, and the fold opens with the voice. */
export function pearl(ctx: CanvasRenderingContext2D, px: number, look: Look, f: Frame) {
  const c = px / 2;
  const R = px * 0.32 * f.breath * (1 + 0.05 * f.energy);
  const [a, b, d] = look.colors;
  const edge = (t: number) => R * (1 + 0.1 * radial(t, f.phase, f.energy));

  ctx.save();
  lightUp(ctx, look, px, f.energy);
  ctx.beginPath();
  for (let i = 0; i <= STEPS; i++) {
    const t = (i / STEPS) * TAU;
    if (i === 0) ctx.moveTo(c + Math.cos(t) * edge(t), c + Math.sin(t) * edge(t));
    else ctx.lineTo(c + Math.cos(t) * edge(t), c + Math.sin(t) * edge(t));
  }
  ctx.closePath();
  const dx = Math.cos(f.spin * 0.5) * R;
  const dy = Math.sin(f.spin * 0.5) * R;
  const base = ctx.createLinearGradient(c - dx, c - dy, c + dx, c + dy);
  base.addColorStop(0, d);
  base.addColorStop(0.45, b);
  base.addColorStop(0.8, a);
  base.addColorStop(1, pick(look.colors, 0.9));
  ctx.fillStyle = base;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();

  // Colour pools.
  for (let i = 0; i < 3; i++) {
    const t = f.spin * (i ? -0.8 : 0.6) + i * 2.1;
    const x = c + Math.cos(t) * R * 0.5;
    const y = c + Math.sin(t * 1.2) * R * 0.5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, R * 0.8);
    g.addColorStop(0, rgba([d, b, "#ffffff"][i]!, 0.75));
    g.addColorStop(1, rgba([d, b, "#ffffff"][i]!, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, px, px);
  }

  // The fold: a pale crescent that turns slowly and widens with energy.
  const turn = f.spin * 0.35 + 0.6;
  ctx.save();
  ctx.translate(c + Math.cos(turn) * R * 0.3, c + Math.sin(turn) * R * 0.3);
  ctx.rotate(turn + Math.PI / 2);
  const fold = ctx.createLinearGradient(-R * 0.5, 0, R * 0.5, 0);
  fold.addColorStop(0, "rgba(255, 255, 255, 0)");
  fold.addColorStop(0.55, "rgba(255, 255, 255, 0.35)");
  fold.addColorStop(1, "rgba(255, 255, 255, 0.95)");
  ctx.fillStyle = fold;
  ctx.beginPath();
  ctx.ellipse(0, 0, R * (0.4 + 0.22 * f.energy), R * 1.1, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Soft white rim, inside the clip so it never spills past the sphere.
  const rim = ctx.createRadialGradient(c, c, R * 0.72, c, c, R * 1.1);
  rim.addColorStop(0, "rgba(255, 255, 255, 0)");
  rim.addColorStop(1, "rgba(255, 255, 255, 0.5)");
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, px, px);
  ctx.restore();

}
