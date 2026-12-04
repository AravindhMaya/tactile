// Small SVG helpers shared by the component and the static export.
import type { Point, Shape } from "./geometry.ts";
import type { Icon } from "./types.ts";

export const toPath = (p: Shape) => "M" + p.map((q) => `${+q[0].toFixed(2)} ${+q[1].toFixed(2)}`).join("L");
export const toPoints = (d: string): Shape => d.slice(1).split("L").map((q) => q.split(" ").map(Number) as Point);

export function look({ cap, line, angle }: { cap: "round" | "butt" | "square"; line: "solid" | "dashed" | "dotted"; angle: number }) {
  const a = (angle * Math.PI) / 180;
  return {
    dash: line === "dashed" ? "3 3" : line === "dotted" ? "0.01 2.6" : "",
    period: line === "dotted" ? 2.61 : 6,
    // Dots disappear without round ends.
    cap: line === "dotted" ? ("round" as const) : cap,
    x: Math.cos(a) * 11,
    y: Math.sin(a) * 11,
  };
}

/** Drop points that lie on a straight run, so the exported file stays small. */
function simplify(p: Shape, tolerance = 0.04): Shape {
  const a = p[0]!, b = p[p.length - 1]!, length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const q = p[i]!;
    const off = length < 1e-6 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / length;
    if (off > far) [far, at] = [off, i];
  }
  if (far <= tolerance) return [a, b];
  return [...simplify(p.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(p.slice(at), tolerance)];
}

export interface StaticStyle {
  strokeWidth: number;
  cap: "round" | "butt" | "square";
  line: "solid" | "dashed" | "dotted";
  faded: number;
  effect: "mono" | "gradient";
  colors: [string, string, string];
  angle: number;
}

/** One still icon as a standalone SVG. */
export function staticSvg(icon: Icon, s: StaticStyle) {
  const style = look(s), wash = s.effect === "gradient", n = (v: number) => +v.toFixed(2);
  const id = "g-" + icon.name.toLowerCase().replace(/\W+/g, "-");
  const tones = [0.5, 1, 0.8, 0.68, 0.58, 0.5];
  const paths = icon.strokes.map((p, i) => {
    const o = Math.min(1, Math.max(0.05, 1 - (1 - tones[i]!) * (1 - s.faded) * 2));
    return `\n  <path d="${toPath(simplify(p))}"${o < 1 ? ` opacity="${n(o)}"` : ""}/>`;
  });
  const defs = wash
    ? `\n  <defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(12 - style.x)}" y1="${n(12 - style.y)}" x2="${n(12 + style.x)}" y2="${n(12 + style.y)}">${s.colors.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join("")}</linearGradient></defs>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${wash ? `url(#${id})` : "currentColor"}" stroke-width="${s.strokeWidth}" stroke-linecap="${style.cap}" stroke-linejoin="round"${style.dash ? ` stroke-dasharray="${style.dash}"` : ""}>${defs}${paths.join("")}\n</svg>\n`;
}
