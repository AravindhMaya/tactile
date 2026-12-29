import type { Colors, Look } from "./types";

export const TAU = Math.PI * 2;

const rgb = (color: string): [number, number, number] | null => {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (hex) return [parseInt(hex[1]!, 16), parseInt(hex[2]!, 16), parseInt(hex[3]!, 16)];
  const fn = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
  return fn ? [+fn[1]!, +fn[2]!, +fn[3]!] : null;
};

/** "#rrggbb" (or the "rgb(r, g, b)" that mix() returns) to rgba(). Anything else is returned as it is. */
export function rgba(color: string, alpha: number): string {
  const c = rgb(color);
  return c ? `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})` : color;
}

/** Blend two "#rrggbb" colours. */
export function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  if (!x || !y) return a;
  return `rgb(${Math.round(x[0] + (y[0] - x[0]) * t)}, ${Math.round(x[1] + (y[1] - x[1]) * t)}, ${Math.round(x[2] + (y[2] - x[2]) * t)})`;
}

/** A colour along the three, 0 to 1, wrapping so the sweep has no seam. */
export function pick([a, b, c]: Colors, u: number): string {
  const k = ((u % 1) + 1) % 1 * 3;
  return k < 1 ? mix(a, b, k) : k < 2 ? mix(b, c, k - 1) : mix(c, a, k - 2);
}

/** The colours swept around a centre; a straight blend where conic gradients are missing. */
export function sweep(ctx: CanvasRenderingContext2D, cx: number, cy: number, spin: number, [a, b, c]: Colors): CanvasGradient {
  const g =
    typeof ctx.createConicGradient === "function"
      ? ctx.createConicGradient(spin, cx, cy)
      : ctx.createLinearGradient(cx - 100 * Math.cos(spin), cy - 100 * Math.sin(spin), cx + 100 * Math.cos(spin), cy + 100 * Math.sin(spin));
  g.addColorStop(0, a);
  g.addColorStop(0.36, b);
  g.addColorStop(0.7, c);
  g.addColorStop(1, a);
  return g;
}

/** Soft light around whatever is drawn next. */
export function lightUp(ctx: CanvasRenderingContext2D, look: Look, px: number, energy: number) {
  if (look.glow <= 0) return;
  ctx.shadowColor = rgba(look.colors[1], 0.7 * look.glow);
  ctx.shadowBlur = px * 0.07 * look.glow * (0.5 + 0.5 * energy);
}

/** Light adds up on a dark surface; on a light one it layers. */
export const blend = (ctx: CanvasRenderingContext2D, look: Look) => {
  ctx.globalCompositeOperation = look.dark ? "lighter" : "source-over";
};

export function disc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
}
