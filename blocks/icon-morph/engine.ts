// Turns one icon into another with the same stroke count. No UI and no shared state.
import { SAMPLES, bounds, distance, type Point, type Shape } from "./geometry.ts";
import type { Icon } from "./types.ts";

export const PRESETS = {
  fluid: { soft: 5, firm: 34, damping: 0.82, gap: 0.07 },
  snappy: { soft: 16, firm: 48, damping: 0.9, gap: 0.03 },
  bouncy: { soft: 9, firm: 28, damping: 0.5, gap: 0.08 },
  calm: { soft: 3, firm: 16, damping: 1, gap: 0.12 },
};
export type Preset = keyof typeof PRESETS;
export type Lead = "actor" | "body" | "together";
export interface MotionOptions {
  preset?: Preset;
  lead?: Lead;
  loop?: boolean;
}

const OPACITY = [0.5, 1, 0.8, 0.68, 0.58, 0.5];
const STEP = 1 / 240;
const { min, max, abs } = Math;

// ---- Which point goes where ----

const isClosed = (p: Shape) => distance(p[0]!, p[SAMPLES - 1]!) < 0.5 && p.some((q) => distance(q, p[0]!) > 2);

/** The cheapest point orders: either direction, and any start point on closed shapes. */
function orders(from: Shape, to: Shape) {
  const ring = isClosed(from) && isClosed(to);
  const list: { index: number[]; cost: number }[] = [];
  for (const reversed of [false, true]) {
    for (let k = 0; k < (ring ? SAMPLES - 1 : 1); k += 4) {
      const index = Array.from({ length: SAMPLES }, (_, j) => {
        const i = reversed ? SAMPLES - 1 - j : j;
        return ring ? (i + k) % (SAMPLES - 1) : i;
      });
      let cost = 0;
      for (let j = 0; j < SAMPLES; j += 4) cost += distance(from[index[j]!]!, to[j]!);
      list.push({ index, cost: cost / (SAMPLES / 4) });
    }
  }
  return list.sort((a, b) => a.cost - b.cost).slice(0, ring ? 4 : 2);
}

function crossings(x: Shape, y: Shape) {
  const side = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let n = 0;
  for (let i = 0; i < SAMPLES - 8; i += 8)
    for (let j = 0; j < SAMPLES - 8; j += 8) {
      const a = x[i]!, b = x[i + 8]!, c = y[j]!, d = y[j + 8]!;
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) n++;
    }
  return n;
}

/** For each new stroke, the old stroke that should become it, with the lowest total cost. */
export function match(from: Shape[], to: Shape[]): number[] {
  const cost = to.map((t, j) =>
    from.map((f, i) => {
      const a = bounds(f), b = bounds(t);
      return orders(f, t)[0]!.cost + 0.3 * distance([a.x, a.y], [b.x, b.y]) + 1.5 * abs(i - j);
    }),
  );
  let best: number[] = [], low = Infinity;
  const used = new Set<number>(), chosen: number[] = [];
  const search = (j: number, sum: number) => {
    if (sum >= low) return;
    if (j === to.length) {
      low = sum;
      best = [...chosen];
      return;
    }
    for (let i = 0; i < from.length; i++) {
      if (used.has(i)) continue;
      used.add(i);
      chosen.push(i);
      search(j + 1, sum + cost[j]![i]!);
      chosen.pop();
      used.delete(i);
    }
  };
  search(0, 0);
  return best;
}

// ---- Motion: every point is a spring that keeps its velocity ----

interface Stroke {
  points: Shape;
  velocity: Point[];
  opacity: number;
  /** Seconds since the last change; negative while waiting its turn. */
  age: number;
}

export function createMorph(first: Icon, options: MotionOptions = {}) {
  let icon = first, clock = 0;
  let motion: Required<MotionOptions> = { preset: "fluid", lead: "actor", loop: true, ...options };

  const pose = (t: number): Shape[] =>
    icon.strokes.map((s, i) => (motion.loop && icon.loop ? icon.loop(s, i, t) : s));
  const rest = (): Stroke[] =>
    pose(0).map((shape, i) => ({
      points: shape.map((q): Point => [q[0], q[1]]),
      velocity: shape.map((): Point => [0, 0]),
      opacity: OPACITY[i] ?? 0.5,
      age: 9,
    }));
  let strokes = rest();

  /** Jump straight to an icon, without animating. */
  function snap(next: Icon) {
    icon = next;
    clock = 0;
    strokes = rest();
  }

  function to(next: Icon) {
    if (next === icon) return;
    if (next.strokes.length !== strokes.length) return snap(next);
    const old = strokes, from = match(old.map((s) => s.points), next.strokes);
    const { gap } = PRESETS[motion.preset];
    const halfway: Shape[] = [];
    icon = next;
    clock = 0;
    strokes = next.strokes.map((target, j) => {
      const s = old[from[j]!]!;
      let best: number[] = [], bestMid: Shape = [], low = Infinity;
      for (const order of orders(s.points, target)) {
        const mid = target.map((q, k): Point => {
          const p = s.points[order.index[k]!]!;
          return [(q[0] + p[0]) / 2, (q[1] + p[1]) / 2];
        });
        const score = order.cost + 0.4 * halfway.reduce((sum, other) => sum + crossings(mid, other), 0);
        if (score < low) [low, best, bestMid] = [score, order.index, mid];
      }
      halfway.push(bestMid);
      const turn = motion.lead === "together" ? 0 : motion.lead === "body" ? j : j === 1 ? 0 : j + 1;
      return {
        points: best.map((i): Point => [...s.points[i]!]),
        velocity: best.map((i): Point => [...s.velocity[i]!]),
        opacity: s.opacity,
        age: -turn * gap,
      };
    });
  }

  function tick(seconds: number) {
    const { soft, firm, damping } = PRESETS[motion.preset];
    for (let left = min(seconds, 0.05); left > 1e-6; left -= STEP) {
      const h = min(STEP, left);
      clock += h;
      const goal = pose(clock), soon = pose(clock + 0.008);
      strokes.forEach((s, n) => {
        s.age += h;
        s.opacity += ((OPACITY[n] ?? 0.5) - s.opacity) * min(1, h * 7);
        for (let j = 0; j < SAMPLES; j++) {
          // Soft just after a change, firm later. Later points follow a beat behind.
          let f = min(1, max(0, (s.age - (j / SAMPLES) * 0.12) / 0.9));
          f = f * f * (3 - 2 * f);
          const w = soft + f * (firm - soft);
          const p = s.points[j]!, v = s.velocity[j]!, q = goal[n]![j]!, next = soon[n]![j]!;
          for (const d of [0, 1] as const) {
            const target = ((next[d] - q[d]) / 0.008) * f;
            v[d] += ((q[d] - p[d]) * w * w - 2 * damping * w * (v[d] - target)) * h;
            p[d] += v[d] * h;
          }
        }
      });
    }
  }

  return {
    to,
    snap,
    tick,
    configure(next: MotionOptions) {
      motion = { ...motion, ...next };
    },
    /** SVG path and opacity per stroke. */
    frame: () =>
      strokes.map((s) => ({
        d: "M" + s.points.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L"),
        opacity: s.opacity,
      })),
  };
}
