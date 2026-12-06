// Maths for the effect layers around the edge light: pill, bars, words, room. No DOM, so it can be tested.

import type { VoiceState } from "./edge";

export const EFFECTS = ["calm", "bars", "words", "horizon", "room-light", "room-edge", "custom"] as const;
export type Effect = (typeof EFFECTS)[number];
/** The effects a preview plays in turn, one per pass of the tour, when none is chosen. */
export const SHOWCASE: ReadonlyArray<Exclude<Effect, "custom">> = ["calm", "bars", "words", "horizon", "room-light", "room-edge"];

export const EFFECT_LABELS: Record<Effect, string> = {
  calm: "Calm", bars: "Voice bars", words: "Living words", horizon: "Horizon", "room-light": "Room light", "room-edge": "Room edge", custom: "Custom",
};

export type FieldKind = "none" | "bars" | "words";
export type RoomKind = "none" | "horizon" | "light" | "edge";

/** Which layers are on. */
export interface Layers {
  pill: boolean;
  edge: boolean;
  field: FieldKind;
  room: RoomKind;
}

export interface CustomLayers {
  pill?: boolean;
  edgeLight?: boolean;
  field?: FieldKind;
  room?: RoomKind;
}

/** Each preset turns on only what it needs. `custom` lets you mix the layers yourself. */
export function layersFor(effect: Effect, custom: CustomLayers = {}): Layers {
  switch (effect) {
    case "bars":
      return { pill: true, edge: false, field: "bars", room: "none" };
    case "words":
      return { pill: true, edge: false, field: "words", room: "none" };
    case "horizon":
      return { pill: true, edge: false, field: "none", room: "horizon" };
    case "room-light":
      return { pill: true, edge: false, field: "none", room: "light" };
    case "room-edge":
      return { pill: true, edge: false, field: "none", room: "edge" };
    case "custom":
      return { pill: custom.pill ?? true, edge: custom.edgeLight ?? true, field: custom.field ?? "none", room: custom.room ?? "none" };
    default:
      return { pill: true, edge: true, field: "none", room: "none" };
  }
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
  wordsGlow: number;
  wordsPace: number;
  roomReach: number;
  roomStrength: number;
  reactivity: number;
}

export const DEFAULT_TUNING: Tuning = {
  edgeSpread: 100, edgeStrength: 100, edgeReach: 100, edgeWeight: 2,
  pillSwell: 100, pillBreath: 100, barsHeight: 100, barsWidth: 3,
  wordsGlow: 100, wordsPace: 100, roomReach: 100, roomStrength: 100, reactivity: 100,
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const pct = (v: number) => Math.max(0, v) / 100;

/** Voice reactivity: how strongly every effect follows the voice. */
export function react(level: number, reactivity: number): number {
  return clamp01(level * pct(reactivity));
}

// ---- Pill ----

export type PillIcon = "bars" | "dots" | "speaker";

/** The voice button while voice is on: its icon, whether it is filled, and its scale. */
export function pillFrame(state: VoiceState, level: number, now: number, swell: number, breath: number): { icon: PillIcon; filled: boolean; scale: number } {
  const lv = clamp01(level);
  if (state === "thinking") return { icon: "dots", filled: false, scale: 1 + 0.1 * pct(breath) * (0.5 + 0.5 * Math.sin(now * 0.0035)) };
  if (state === "speaking") return { icon: "speaker", filled: true, scale: 1 + lv * 0.14 * pct(swell) };
  if (state === "ending") return { icon: "bars", filled: true, scale: 0.94 };
  return { icon: "bars", filled: true, scale: 1 + lv * 0.16 * pct(swell) };
}

/** Height of one of the pill's four bars, px. */
export function pillBar(k: number, level: number, now: number): number {
  return 4 + clamp01(level) * 14 * (0.6 + 0.4 * Math.sin(now * 0.02 + k * 1.3));
}

// ---- Voice bars ----

export const BAR_COUNT = 48;
export const BAR_MAX = 36;

/** Height of bar `i` of `BAR_COUNT`, px. Bars swell in the middle, like a spoken word. */
export function barHeight(i: number, state: VoiceState, level: number, now: number, height: number): number {
  const lv = clamp01(level);
  if (state === "thinking") return 6 + 3 * Math.sin(i * 0.5 - now * 0.012);
  if (state === "idle") return 3;
  const mid = (BAR_COUNT - 1) / 2;
  const envelope = Math.exp(-(((i - mid) / (BAR_COUNT * 0.45)) ** 2));
  const phase = state === "speaking" ? 2 : 0;
  const wave = 0.4 + 0.6 * Math.sin(i * 0.9 + now * 0.03 + phase) ** 2;
  return Math.min(BAR_MAX, 3 + lv * 34 * envelope * pct(height) * wave);
}

// ---- Living words ----

/** How many words are lit after `inState` ms. At 100% pace one word lands every 330 ms. */
export function wordsLit(total: number, state: VoiceState, inState: number, pace: number): number {
  if (state === "idle") return 0;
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
  if (kind === "light") return `radial-gradient(ellipse ${(75 * r).toFixed(0)}% ${(95 * r).toFixed(0)}% at 50% 52%, ${mix(amount * 0.36)}, transparent 100%)`;
  if (kind === "edge") return `radial-gradient(ellipse 80% 110% at 50% 50%, transparent ${Math.max(0, 100 - 58 * r).toFixed(0)}%, ${mix(amount * 0.55)} 100%)`;
  return "none";
}
