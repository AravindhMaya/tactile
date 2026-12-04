// Shapes as evenly spaced points on a 24x24 grid.
export type Point = [number, number];
export type Shape = Point[];

/** Points per stroke. */
export const SAMPLES = 128;
const { cos, sin, hypot, min, max, PI } = Math;

export const distance = (a: Point, b: Point) => hypot(a[0] - b[0], a[1] - b[1]);

/** A polyline, resampled evenly. */
export function path(...points: Point[]): Shape {
  const lengths = points.slice(1).map((q, i) => distance(q, points[i]!));
  const total = lengths.reduce((a, b) => a + b, 0);
  return Array.from({ length: SAMPLES }, (_, j): Point => {
    let s = (j / (SAMPLES - 1)) * total, i = 0;
    while (i < lengths.length - 1 && s > lengths[i]!) s -= lengths[i++]!;
    const k = lengths[i] ? min(1, max(0, s / lengths[i]!)) : 0;
    const a = points[i]!, b = points[i + 1]!;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  });
}

export const arc = (x: number, y: number, r: number, from = -PI / 2, sweep = PI * 2): Shape =>
  Array.from({ length: SAMPLES }, (_, j): Point => {
    const a = from + (sweep * j) / (SAMPLES - 1);
    return [x + cos(a) * r, y + sin(a) * r];
  });

/** A polyline with rounded corners. For a closed shape, repeat the first point at the end. */
export function rounded(points: Point[], radius = 1.2, closed = false): Shape {
  const corners = closed ? points.slice(0, -1) : points;
  const n = corners.length;
  const out: Point[] = [];
  const toward = (a: Point, b: Point): Point => {
    const length = distance(a, b), k = min(radius, length / 2) / length;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  const corner = (i: number) => {
    const q = corners[i]!, a = toward(q, corners[(i - 1 + n) % n]!), b = toward(q, corners[(i + 1) % n]!);
    for (let step = 0; step <= 12; step++) {
      const t = step / 12, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], u * u * a[1] + 2 * u * t * q[1] + t * t * b[1]]);
    }
  };
  if (closed) {
    for (let i = 0; i < n; i++) corner(i);
    out.push([...out[0]!]);
  } else {
    out.push(corners[0]!);
    for (let i = 1; i < n - 1; i++) corner(i);
    out.push(corners[n - 1]!);
  }
  return path(...out);
}

export function box(x: number, y: number, right: number, bottom: number, radius: number): Shape {
  const m = (x + right) / 2;
  return rounded([[m, y], [right, y], [right, bottom], [x, bottom], [x, y], [m, y]], radius, true);
}

// ---- Transforms for idle loops ----

export function bounds(p: Shape) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const left = min(...xs), right = max(...xs), top = min(...ys), bottom = max(...ys);
  return { left, right, top, bottom, x: (left + right) / 2, y: (top + bottom) / 2 };
}
export const scale = (p: Shape, cx: number, cy: number, sx: number, sy = sx): Shape =>
  p.map((q) => [cx + (q[0] - cx) * sx, cy + (q[1] - cy) * sy]);
export const move = (p: Shape, x: number, y: number): Shape => p.map((q) => [q[0] + x, q[1] + y]);
export const rotate = (p: Shape, a: number, c = 12): Shape =>
  p.map((q) => [c + (q[0] - c) * cos(a) - (q[1] - c) * sin(a), c + (q[0] - c) * sin(a) + (q[1] - c) * cos(a)]);
/** 0 to 1 and back, once per period. */
export const wave = (t: number, period: number, phase = 0) => 0.5 - 0.5 * cos(PI * 2 * (t / period - phase));
/** Shrink from the left, like a line being typed. */
export function typing(p: Shape, t: number, order: number, amount = 0.45): Shape {
  const b = bounds(p);
  return scale(p, b.left, b.y, 1 - amount * wave(t, 2, order * 0.14), 1);
}
export function pulse(p: Shape, t: number, order: number, amount: number, period = 1.8): Shape {
  const b = bounds(p);
  return scale(p, b.x, b.y, 1 - amount * wave(t, period, order * 0.14));
}
