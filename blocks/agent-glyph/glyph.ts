// Icons as data, plus the engine that turns any one into any other.
// Every icon is exactly three strokes: A body, B actor, C detail. A stroke that is not needed shrinks to a dot.
// Closed shapes start at the top and run clockwise; open strokes run left to right, top to bottom.
export type Point = [number, number];
export type Stroke = { p: Point[]; o: number };
export type Trio<T> = [T, T, T];
export type Icon = { period: number; pose: (t: number) => Trio<Stroke> };
export type GlyphState = "thinking" | "searching" | "reading" | "writing" | "running" | "done" | "approval" | "error";

const { sin, cos, abs, min, max, hypot, PI } = Math;
const TAU = PI * 2;
const M = 64;
const clamp = (v: number) => max(0, min(1, v));
/** 0 → 1 → 0 once per period. */
const swing = (t: number, T: number) => 0.5 - 0.5 * cos((TAU * t) / T);
/** Whole turns that ease at the start of each one. */
const turn = (t: number, T: number) => {
  const n = Math.floor(t / T), k = t / T - n;
  return n + k * k * (3 - 2 * k);
};

// Tones are shared by every icon: body soft, actor bright, detail in between.
const TONE: Trio<number> = [0.42, 1, 0.68];
type Shape = Point[];
const curve = (f: (u: number) => Point): Shape => Array.from({ length: M }, (_, i) => f(i / (M - 1)));
const dist = (a: Point, b: Point) => hypot(a[0] - b[0], a[1] - b[1]);
const path = (...pts: Point[]): Shape => {
  const len = pts.slice(1).map((q, i) => dist(q, pts[i]!));
  const total = len.reduce((a, b) => a + b, 0);
  return curve((u) => {
    let d = u * total, i = 0;
    while (i < len.length - 1 && d > len[i]!) d -= len[i++]!;
    const k = len[i] ? clamp(d / len[i]!) : 0;
    const a = pts[i]!, b = pts[i + 1]!;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  });
};
const oval = (x: number, y: number, rx: number, ry = rx, from = -PI / 2, sweep = TAU): Shape =>
  curve((u) => [x + cos(from + sweep * u) * rx, y + sin(from + sweep * u) * ry]);
const dot = (x: number, y: number): Shape => curve((u) => [x + u * 0.2, y]);
const lemniscate = (a: number): Point => {
  const d = 1 + sin(a) ** 2;
  return [(24 * cos(a)) / d, (-26 * sin(a) * cos(a)) / d];
};

const icon = (period: number, shapes: (t: number) => Trio<Shape>, tones: Trio<number> = TONE): Icon => ({
  period,
  pose: (t) => {
    const [a, b, c] = shapes(t);
    return [{ p: a, o: tones[0] }, { p: b, o: tones[1] }, { p: c, o: tones[2] }];
  },
});

export const ICONS = {
  loop: icon(2, (t) => [
    curve((u) => lemniscate(PI / 2 - u * TAU)),
    curve((u) => lemniscate(4.22 - turn(t, 2) * TAU + 1.6 * (1 - u))),
    dot(0, 0),
  ]),
  orbit: icon(1.8, (t) => [oval(0, 0, 19), oval(0, 0, 19, 19, -0.3 + turn(t, 1.8) * TAU, 1.5), oval(0, 0, 5 * swing(t, 0.9) + 0.02)]),
  spokes: icon(1.2, (t) => {
    const spin = (t / 1.2) * PI; // half a turn per period, constant speed
    const spoke = (deg: number) => {
      const a = (deg * PI) / 180 + spin, x = cos(a) * 20, y = sin(a) * 20;
      return path([x, y], [-x, -y]);
    };
    return [spoke(-90), spoke(-30), spoke(-150)];
  }),
  globe: icon(2.4, (t) => [oval(0, 0, 20), path([-20, 0], [20, 0]), oval(0, 0, 9 + 8 * swing(t, 2.4), 20)]),
  magnifier: icon(2, (t) => {
    const a = turn(t, 2) * TAU, x = -3 + sin(a) * 4, y = -3 + (1 - cos(a)) * 3;
    return [oval(x, y, 15), path([x + 11, y + 11], [x + 23, y + 23]), oval(x, y, 9, 9, PI, PI * 0.75)];
  }),
  page: icon(2.2, (t) => {
    const y = 11 - 20 * swing(t, 2.2);
    return [
      path([0, -22], [16, -22], [16, 22], [-16, 22], [-16, -22], [0, -22]),
      path([-21, y], [21, y]),
      path([0, -14], [7, -14], [7, -6], [-7, -6], [-7, -14], [0, -14]),
    ];
  }),
  eye: icon(2.4, (t) => {
    const x = 7 * sin((TAU * t) / 2.4);
    return [curve((u) => [22 * sin(u * TAU), -14 * cos(u * TAU) * abs(cos(u * TAU)) ** 0.2]), oval(x, 0, 7), dot(x, 0)];
  }),
  pencil: icon(2, (t) => {
    const k = swing(t, 2), x = -12 + k * 10, y = 11;
    return [
      path([x + 20, y - 30], [x + 28, y - 23], [x + 10, y - 3], [x, y], [x + 3, y - 10], [x + 20, y - 30]),
      path([-20, 19], [k * 20, 19]),
      path([x + 7, y - 7], [x + 21, y - 23]),
    ];
  }),
  reply: icon(1.8, (t) => {
    const k = swing(t, 1.8);
    return [
      path([0, -14], [18, -14], [18, 10], [-2, 10], [-11, 18], [-9, 10], [-18, 10], [-18, -14], [0, -14]),
      path([-11, 2], [7 + 5 * k, 2]),
      path([-11, -7], [5 + 6 * k, -7]),
    ];
  }),
  brackets: icon(1.4, (t) => {
    const n = 3 * swing(t, 1.4);
    return [path([-8 - n, -17], [-23 - n, 0], [-8 - n, 17]), path([5, -17], [-5, 17]), path([8 + n, -17], [23 + n, 0], [8 + n, 17])];
  }, [0.55, 1, 0.55]),
  terminal: icon(1.6, (t) => [
    path([0, -18], [22, -18], [22, 18], [-22, 18], [-22, -18], [0, -18]),
    path([-13, -8], [-5, 0], [-13, 8]),
    path([0, 8], [10 + 5 * swing(t, 1.6), 8]),
  ]),
  check: icon(3, () => [oval(0, 0, 20), path([-10, 1], [-3, 8], [11, -7]), dot(8, 0)], [0.42, 1, 0]),
  shield: icon(3, () => [path([0, -22], [18, -15], [15, 7], [0, 22], [-15, 7], [-18, -15], [0, -22]), path([-8, 0], [-2, 6], [9, -6]), dot(8, 0)], [0.42, 1, 0]),
  pause: icon(1.6, (t) => {
    const k = 2 * swing(t, 1.6);
    return [oval(0, 0, 20), path([-6, -8 - k], [-6, 8 + k]), path([6, -8 - k], [6, 8 + k])];
  }),
  warning: icon(1.8, (t) => {
    const k = (t % 1.8) / 1.8, x = k < 0.35 ? sin((k / 0.35) * TAU * 3) * 2.5 * (1 - k / 0.35) : 0;
    return [path([x, -21], [x + 22, 17], [x - 22, 17], [x, -21]), path([x, -8], [x, 4]), oval(x, 11, 1)];
  }),
} satisfies Record<string, Icon>;

export type IconName = keyof typeof ICONS;

/** What each agent state says, which icons it may use (first is the default) and which stroke moves first. */
export const STATES: Record<GlyphState, { label: string; text: string; icons: IconName[]; lead: Trio<number> }> = {
  thinking: { label: "Thinking", text: "Thinking it through", icons: ["loop", "orbit", "spokes"], lead: [1, 0, 2] },
  searching: { label: "Searching", text: "Searching the web", icons: ["globe", "magnifier"], lead: [0, 1, 2] },
  reading: { label: "Reading", text: "Reading files", icons: ["page", "eye"], lead: [1, 0, 2] },
  writing: { label: "Writing", text: "Writing the reply", icons: ["pencil", "reply"], lead: [1, 2, 0] },
  running: { label: "Running", text: "Running code", icons: ["brackets", "terminal"], lead: [1, 0, 2] },
  done: { label: "Done", text: "Done", icons: ["check", "shield"], lead: [0, 2, 1] },
  approval: { label: "Approval", text: "Waiting for your approval", icons: ["pause"], lead: [0, 1, 2] },
  error: { label: "Error", text: "Something went wrong", icons: ["warning"], lead: [0, 1, 2] },
};

// ---- Correspondence: which point of the old stroke goes to which point of the new ----

const closed = (p: Shape) => dist(p[0]!, p[M - 1]!) < 2 && p.some((q) => dist(q, p[0]!) > 6);

function orders(from: Shape, to: Shape) {
  const loop = closed(from) && closed(to);
  const list: { index: number[]; cost: number }[] = [];
  for (const reversed of [false, true]) {
    for (let k = 0; k < (loop ? M - 1 : 1); k += 3) {
      const index = Array.from({ length: M }, (_, j) => {
        const i = reversed ? M - 1 - j : j;
        return loop ? (i + k) % (M - 1) : i;
      });
      let cost = 0;
      for (let j = 0; j < M; j += 4) cost += dist(from[index[j]!]!, to[j]!);
      list.push({ index, cost: cost / 16 });
    }
  }
  return list.sort((a, b) => a.cost - b.cost).slice(0, loop ? 4 : 2);
}

function crossings(s: Trio<Shape>) {
  const side = (a: Point, b: Point, c: Point) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let n = 0;
  for (let x = 0; x < 3; x++)
    for (let y = x + 1; y < 3; y++)
      for (let i = 0; i < M - 4; i += 4)
        for (let j = 0; j < M - 4; j += 4) {
          const a = s[x]![i]!, b = s[x]![i + 4]!, c = s[y]![j]!, d = s[y]![j + 4]!;
          if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) n++;
        }
  return n;
}

/** Pick the point order for all three strokes with the least travel and the fewest knots. */
export function plan(from: Trio<Shape>, to: Trio<Stroke>): Trio<number[]> {
  const a = orders(from[0], to[0].p), b = orders(from[1], to[1].p), c = orders(from[2], to[2].p);
  type Order = (typeof a)[number];
  let best: Trio<Order> = [a[0]!, b[0]!, c[0]!], low = Infinity;
  for (const x of a)
    for (const y of b)
      for (const z of c) {
        const mid = (m: Order, s: 0 | 1 | 2) =>
          to[s].p.map((q, j): Point => [(q[0] + from[s][m.index[j]!]![0]) / 2, (q[1] + from[s][m.index[j]!]![1]) / 2]);
        const half: Trio<Shape> = [mid(x, 0), mid(y, 1), mid(z, 2)];
        const score = x.cost + y.cost + z.cost + crossings(half) * 2.5;
        if (score < low) {
          low = score;
          best = [x, y, z];
        }
      }
  return [best[0].index, best[1].index, best[2].index];
}

// ---- Motion: every point is a spring that keeps its velocity ----

const STEP = 1 / 240;
/** A state stays at least this long, so quick changes never flicker. */
const MIN_HOLD = 0.9;

export function createGlyph(first: GlyphState, firstIcon: IconName) {
  let state = first, name = firstIcon, age = 9, clock = 0, energy = 0, lead = STATES[first].lead;
  let queued: { state: GlyphState; name: IconName } | null = null;
  const make = (s: Stroke) => ({ o: s.o, p: s.p.map((q): Point => [q[0], q[1]]), v: s.p.map((): Point => [0, 0]) });
  type Body = Trio<ReturnType<typeof make>>;
  const rest = (n: IconName): Body => {
    const [a, b, c] = ICONS[n].pose(0);
    return [make(a), make(b), make(c)];
  };
  const body = rest(name);

  function change(next: { state: GlyphState; name: IconName }) {
    ({ state, name } = next);
    age = 0;
    clock = ICONS[name].period * 0.2; // join the new loop already moving
    lead = STATES[state].lead;
    const index = plan([body[0].p, body[1].p, body[2].p], ICONS[name].pose(clock + 0.5));
    body.forEach((s, n) => {
      const order = index[n]!, p = s.p, v = s.v;
      s.p = order.map((i): Point => [p[i]![0], p[i]![1]]);
      s.v = order.map((i): Point => [v[i]![0], v[i]![1]]);
    });
  }

  return {
    /** Only the latest request is kept. */
    request(next: GlyphState, icon: IconName) {
      queued = next === state && icon === name ? null : { state: next, name: icon };
    },
    tick(dt: number) {
      if (queued && age >= MIN_HOLD) {
        change(queued);
        queued = null;
      }
      for (let left = min(dt, 0.05); left > 1e-6; left -= STEP) {
        const h = min(STEP, left);
        age += h;
        clock += h;
        const goal = ICONS[name].pose(clock), soon = ICONS[name].pose(clock + 0.008);
        body.forEach((s, n) => {
          const a = age - lead.indexOf(n) * 0.07;
          s.o += (goal[n]!.o - s.o) * min(1, h * 7);
          for (let j = 0; j < M; j++) {
            // Soft just after a change (flowing), firm later (crisp). Later points follow a beat behind.
            const f = clamp((a - (j / M) * 0.12) / 0.9);
            const w = 5 + f * f * (3 - 2 * f) * 34, z = 0.82 + 0.18 * f;
            const p = s.p[j]!, v = s.v[j]!, q = goal[n]!.p[j]!, next = soon[n]!.p[j]!;
            for (const d of [0, 1] as const) {
              const target = ((next[d] - q[d]) / 0.008) * f;
              v[d] += ((q[d] - p[d]) * w * w - 2 * z * w * (v[d] - target)) * h;
              p[d] += v[d] * h;
            }
          }
        });
      }
      energy = body.reduce((sum, s) => sum + s.v.reduce((m, v) => m + hypot(v[0], v[1]), 0), 0) / (3 * M);
    },
    /** Jump straight to a pose, for reduced motion. */
    snap(next: GlyphState, icon: IconName) {
      state = next;
      name = icon;
      queued = null;
      [body[0], body[1], body[2]] = rest(name);
    },
    /** How fast the strokes are moving; high during a change. */
    energy: () => energy,
    /** SVG path and opacity per stroke. Kinks are relaxed only while a change is moving fast. */
    frame() {
      const soft = clamp((energy - 4) / 30) * 0.5 * clamp((1.2 - age) / 0.4);
      return body.map((s) => {
        let p = s.p;
        for (let k = 0; k < 6 && soft > 0.01; k++) {
          const ring = closed(p), cur = p;
          p = cur.map((q, j): Point => {
            if (!ring && (j === 0 || j === M - 1)) return q;
            const a = cur[(j + M - 2) % (M - 1)]!, b = cur[(j + 1) % (M - 1)]!;
            return [q[0] + ((a[0] + b[0]) / 2 - q[0]) * soft, q[1] + ((a[1] + b[1]) / 2 - q[1]) * soft];
          });
        }
        return { d: "M" + p.map((q) => `${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("L"), o: clamp(s.o) };
      });
    },
  };
}
