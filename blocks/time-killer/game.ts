// Time Killer rules. No React, no DOM. y is height above the ground in px.
export type Kind = "runner" | "glide";
export type Thing = { type: "ghost" | "bar" | "coin"; x: number; y: number; w: number; h: number };

export const SCENE_H = 160;
export const GROUND = SCENE_H - 14; // screen y of the floor line
export const PLAYER = { x: 44, size: 28 };
export const CEILING = GROUND - 26 - PLAYER.size; // stays below the hint text

export type Game = {
  kind: Kind; width: number; phase: "ready" | "play" | "over";
  y: number; vy: number; held: boolean;
  t: number; dist: number; coins: number; score: number; wait: number; spawned: number;
  things: Thing[]; rand: () => number;
};

export function createGame(kind: Kind, width = 600, rand: () => number = Math.random): Game {
  return { kind, width, rand, phase: "ready", y: 0, vy: 0, held: false, t: 0, dist: 0, coins: 0, score: 0, wait: kind === "runner" ? RUNWAY : 0.6, spawned: 0, things: [] };
}

export function press(g: Game): Game {
  if (g.phase === "over") g = createGame(g.kind, g.width, g.rand);
  const jump = g.kind === "runner" && g.y === 0;
  return { ...g, phase: "play", held: true, vy: jump ? 470 : g.vy };
}

export const release = (g: Game): Game => ({ ...g, held: false });

// Chrome dino pacing: a clear runway, then a slow, steady climb.
// Jetpack Joyride pacing: coins first, then one hazard at a time.
export const speedAt = (kind: Kind, t: number) =>
  kind === "runner" ? Math.min(330, 160 + t * 2.4) : Math.min(260, 150 + t * 1.8);

/** Seconds of clear ground before the first obstacle or hazard. */
export const RUNWAY = 2.5;

const bar = (x: number, y: number, w: number, h: number): Thing => ({ type: "bar", x, y, w, h });
const ghost = (x: number, y: number): Thing => ({ type: "ghost", x, y, w: 18, h: 18 });

// Floor obstacles only at first; floating ones join later, like the dino's birds.
function runnerThing(g: Game, x: number): Thing {
  const list = [bar(x, 0, 8, 26), ghost(x, 0), bar(x, 0, 44, 8)];
  if (g.t > 20) list.push(ghost(x, 30), bar(x, 30, 52, 8));
  return list[Math.floor(g.rand() * list.length)]!;
}

/** Five to eight coins in a row or an arc. */
function coinTrail(g: Game, x: number): Thing[] {
  const n = 5 + Math.floor(g.rand() * 4);
  const arc = g.rand() < 0.5 ? 34 : 0;
  const base = 6 + g.rand() * (CEILING + PLAYER.size - 22 - arc);
  return Array.from({ length: n }, (_, i) => ({
    type: "coin" as const, x: x + i * 15, y: base + Math.sin((i / (n - 1)) * Math.PI) * arc, w: 10, h: 10,
  }));
}

function zapper(g: Game, x: number): Thing {
  const top = CEILING + PLAYER.size;
  if (g.t > 20 && g.rand() < 0.3) return ghost(x, g.rand() * (top - 18));
  const len = Math.round(34 + g.rand() * 28);
  const flat = g.rand() < 0.5;
  const w = flat ? len : 8;
  const h = flat ? 8 : len;
  // Zappers often hug the floor or ceiling, leaving one clear way past.
  const r = g.rand();
  const y = r < 0.35 ? 0 : r < 0.7 ? top - h : g.rand() * (top - h);
  return bar(x, y, w, h);
}

/** What arrives next, and how many seconds until the one after. */
function spawn(g: Game): { things: Thing[]; wait: number } {
  const x = g.width + 20;
  const ramp = Math.min(1, g.t / 60); // 0 = opening, 1 = full pace
  if (g.kind === "runner") return { things: [runnerThing(g, x)], wait: 1.7 - ramp * 0.6 + g.rand() * (0.9 - ramp * 0.3) };
  // Glide takes turns: a coin trail, then a zapper.
  const coinsTurn = g.spawned % 2 === 0;
  return { things: coinsTurn ? coinTrail(g, x) : [zapper(g, x)], wait: 1.7 - ramp * 0.35 };
}

/** True when the player touches a thing. The player box is inset a little to feel fair. */
export function hits(y: number, o: Thing) {
  const left = PLAYER.x + 4;
  const right = PLAYER.x + PLAYER.size - 4;
  return o.x < right && o.x + o.w > left && o.y < y + PLAYER.size - 4 && o.y + o.h > y + 1;
}

export function step(g: Game, dt: number): Game {
  if (g.phase !== "play") return g;
  const t = g.t + dt;
  const speed = speedAt(g.kind, t);
  let { y, vy, wait, coins, spawned } = g;

  const accel = g.kind === "runner" ? -1500 : g.held ? 1900 - 900 : -900;
  vy += accel * dt;
  if (g.kind === "glide") vy = Math.max(-320, Math.min(320, vy));
  y += vy * dt;
  if (y <= 0) { y = 0; vy = Math.max(0, vy); }
  if (g.kind === "glide" && y >= CEILING) { y = CEILING; vy = Math.min(0, vy); }

  let things = g.things.map((o) => ({ ...o, x: o.x - speed * dt })).filter((o) => o.x + o.w > -10);
  wait -= dt;
  if (wait <= 0) {
    const next = spawn({ ...g, t, spawned });
    things = things.concat(next.things);
    wait = next.wait;
    spawned++;
  }

  let over = false;
  things = things.filter((o) => {
    if (!hits(y, o)) return true;
    if (o.type === "coin") { coins++; return false; }
    over = true;
    return true;
  });

  const dist = g.dist + speed * dt;
  return { ...g, t, y, vy, wait, spawned, coins, things, dist, score: Math.floor(dist / 10) + coins * 10, phase: over ? "over" : "play" };
}

/** The box grows only while the agent works, with nothing typed, after the delay. */
export const shouldExpand = (thinking: boolean, value: string, waitedMs: number, delayMs: number) =>
  thinking && value === "" && waitedMs >= delayMs;

/** A key that types a character. Space is the game button, so it does not count. */
export const isTypingKey = (e: { key: string; ctrlKey?: boolean; metaKey?: boolean }) =>
  e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey;
