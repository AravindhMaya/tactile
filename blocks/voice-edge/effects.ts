// Maths for the effect layers: pill, field (bars or words), room, and the optional edge light. No DOM, so it can be tested.
// Follows the "Voice Edge: effect options" board: one composer, three layers you can mix.

import type { VoiceState } from "./edge";

export type FieldKind = "none" | "bars" | "words";
export type RoomKind = "none" | "horizon" | "light" | "edge";

/** One effect at a time. The others are completely off. */
export const EFFECTS = ["edge", "pill", "bars", "words", "room"] as const;
export type Effect = (typeof EFFECTS)[number];

/** Which layers draw. */
export interface Layers {
  /** The light on the edge of the composer. */
  edge: boolean;
  /** The voice button becomes a breathing pill. */
  pill: boolean;
  field: FieldKind;
  room: RoomKind;
}

/** The layers for one chosen effect. `room` says which room light, and only matters for the `room` effect. */
export function layersFor(effect: Effect, room: Exclude<RoomKind, "none"> = "horizon"): Layers {
  return {
    edge: effect === "edge",
    pill: effect === "pill",
    field: effect === "bars" ? "bars" : effect === "words" ? "words" : "none",
    room: effect === "room" ? room : "none",
  };
}

/** Every slider, in percent unless noted. 100 is the default look. */
export interface Tuning {
  edgeSpread: number;
  edgeStrength: number;
  edgeReach: number;
  /** Line weight of the edge, px. */
  edgeWeight: number;
  pillSwell: number;
  pillBreath: number;
  barsHeight: number;
  /** Bar width, px. */
  barsWidth: number;
  /** Space between bars, px. */
  barsGap: number;
  /** How many bars. */
  barsCount: number;
  /** How fast the voice travels outward from the middle, percent. */
  barsSpeed: number;
  /** How smoothly the bars rise and fall, percent. */
  barsSmooth: number;
  wordsGlow: number;
  wordsPace: number;
  roomReach: number;
  roomStrength: number;
  reactivity: number;
}

export const DEFAULT_TUNING: Tuning = {
  edgeSpread: 100, edgeStrength: 100, edgeReach: 100, edgeWeight: 2,
  pillSwell: 100, pillBreath: 100, barsHeight: 100, barsWidth: 2, barsGap: 5, barsCount: 32, barsSpeed: 100, barsSmooth: 100,
  wordsGlow: 100, wordsPace: 100, roomReach: 100, roomStrength: 100, reactivity: 100,
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const pct = (v: number) => Math.max(0, v) / 100;

/** Voice reactivity: how strongly every effect follows the voice. While typing the voice is followed a little softer. */
export function react(level: number, reactivity: number, typing = false): number {
  return clamp01(level * pct(reactivity) * (typing ? 0.8 : 1));
}

/** The level while the turn ends: it falls from half to nothing over `ms`. */
export function endingLevel(inState: number, ms: number): number {
  return Math.max(0, 0.5 * (1 - inState / ms));
}

// ---- Pill ----

export type PillIcon = "mic" | "bars" | "dots" | "speaker";
/** Colour of the pill: the text colour, the listening colour, the speaking colour, or a soft speaking tint. */
export type PillTone = "ink" | "first" | "second" | "soft";

const breathe = (now: number, period: number) => 0.5 - 0.5 * Math.cos((now / period) * Math.PI * 2);

/** The mic pill: its icon, colour and scale. It breathes when idle and while thinking, and swells with the voice. */
export function pillFrame(state: VoiceState, level: number, now: number, swell: number, breath: number): { icon: PillIcon; tone: PillTone; scale: number } {
  const lv = clamp01(level);
  switch (state) {
    case "idle":
      return { icon: "mic", tone: "ink", scale: 1 + 0.08 * pct(breath) * breathe(now, 3600) };
    case "thinking":
      return { icon: "dots", tone: "soft", scale: 1 + 0.08 * pct(breath) * breathe(now, 1800) };
    case "speaking":
      return { icon: "speaker", tone: "second", scale: 1 + lv * 0.14 * pct(swell) };
    case "ending":
      return { icon: "bars", tone: "first", scale: 0.94 };
    default:
      return { icon: "bars", tone: "first", scale: 1 + lv * 0.16 * pct(swell) };
  }
}

/** Height of one of the pill's four bars, px. */
export function pillBar(k: number, level: number, now: number): number {
  return 4 + clamp01(level) * 14 * (0.6 + 0.4 * Math.sin(now * 0.02 + k * 1.3));
}

// ---- Voice bars ----

export const BAR_COUNT = 36;
export const BAR_MAX = 40;

/** Height of bar `i` of `BAR_COUNT`, px. Flat dots when idle, a slow wave while thinking, tall bars with your voice. */
export function barHeight(i: number, state: VoiceState, level: number, now: number, height: number, count: number = BAR_COUNT): number {
  const lv = clamp01(level);
  if (state === "thinking") return 6 + 4 * Math.sin(i * 0.5 - now * 0.012);
  if (state === "idle") return 3;
  const envelope = Math.exp(-(((i - (count - 1) / 2) / (count * 0.36)) ** 2));
  const phase = state === "speaking" ? 2 : 0;
  const wave = 0.4 + 0.6 * Math.sin(i * 0.9 + now * 0.03 + phase) ** 2;
  return Math.min(BAR_MAX, 3 + lv * 32 * envelope * pct(height) * wave);
}

export type BarsMotion = "spread" | "wave";

/** Milliseconds between steps of the voice travelling outward, at 100% speed. */
export const SPREAD_STEP = 55;

/** One step of the "spread" motion: the newest level enters at the middle and every older one moves a bar outward. */
export function pushLevel(history: ReadonlyArray<number>, level: number): number[] {
  return [clamp01(level), ...history.slice(0, history.length - 1)];
}

/** Target height of bar `i` for the "spread" motion, px. `history[d]` is the level `d` steps from the middle. */
export function spreadHeight(i: number, count: number, history: ReadonlyArray<number>, height: number): number {
  const d = Math.round(Math.abs(i - (count - 1) / 2));
  const lv = history[Math.min(d, history.length - 1)] ?? 0;
  const taper = 1 - (d / (count / 2 + 1)) ** 2 * 0.6;
  return Math.min(BAR_MAX, 3 + lv * 34 * pct(height) * taper);
}

/** Ease `from` toward `to` over `dt` ms; a larger `smooth` (percent) is slower and gentler. */
export function ease(from: number, to: number, dt: number, smooth: number): number {
  const tau = 20 + 110 * pct(smooth);
  return from + (to - from) * (1 - Math.exp(-dt / tau));
}

// ---- Living words ----

/** How many words are lit after `inState` ms. Idle shows its prompt as it is. At 100% pace one word lands every 330 ms while listening or speaking. */
export function wordsLit(total: number, state: VoiceState, inState: number, pace: number): number {
  if (state !== "listening" && state !== "speaking") return total;
  return Math.min(total, Math.floor(inState / (330 / Math.max(0.05, pct(pace)))) + 1);
}

/** Glow radius around the word being heard, px. */
export function wordGlow(level: number, glow: number): number {
  return (4 + clamp01(level) * 14) * pct(glow);
}

// ---- Room ----

/** How lit the room is, 0 to 1: the voice while it talks, a slow breath while thinking. */
export function roomAmount(state: VoiceState, level: number, now: number, strength: number): number {
  const base = state === "thinking" ? 0.2 + 0.1 * Math.sin(now * 0.003) : state === "idle" ? 0.04 : clamp01(level);
  return clamp01(base * pct(strength));
}

/** Background painted behind the chat. `colour` is the light, `amount` 0 to 1, `reach` in percent. It is transparent where it is dark, so it works over any background. */
export function roomBackground(kind: RoomKind, colour: string, amount: number, reach: number): string {
  const r = pct(reach);
  const mix = (a: number) => `color-mix(in srgb, ${colour} ${(clamp01(a) * 100).toFixed(1)}%, transparent)`;
  if (kind === "horizon") return `linear-gradient(to top, ${mix(amount * 0.75)} 0%, transparent ${Math.min(100, (20 + amount * 60) * r).toFixed(1)}%)`;
  if (kind === "light") return `radial-gradient(ellipse ${(75 * r).toFixed(0)}% ${(95 * r).toFixed(0)}% at 50% 52%, ${mix(amount * 0.36)}, transparent 74%)`;
  if (kind === "edge") return `radial-gradient(ellipse 80% 110% at 50% 50%, transparent ${Math.max(0, 100 - 58 * r).toFixed(0)}%, ${mix(amount * 0.55)} 100%)`;
  return "none";
}
