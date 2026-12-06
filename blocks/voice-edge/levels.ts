export type VoiceState = "idle" | "listening" | "typing" | "ending" | "thinking" | "speaking";
export type FieldMode = "none" | "bars" | "words";
export type RoomMode = "none" | "horizon" | "light" | "edge";

export const VOICE_STATES: readonly VoiceState[] = ["idle", "listening", "typing", "ending", "thinking", "speaking"];

export const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/** What a screen reader hears when the state changes. */
export const STATUS: Record<VoiceState, string> = {
  idle: "Voice mode on",
  listening: "Listening",
  typing: "Listening, typing",
  ending: "Finishing your turn",
  thinking: "Thinking",
  speaking: "Speaking",
};

/** Which accent a state uses. Listening is the first colour; the assistant's turn is the second. */
export function accentOf(state: VoiceState): "ac" | "ac2" | "muted" {
  if (state === "idle") return "muted";
  return state === "thinking" || state === "speaking" ? "ac2" : "ac";
}

export type PillIcon = "mic" | "bars" | "dots" | "speaker";

export function iconOf(state: VoiceState): PillIcon {
  if (state === "idle") return "mic";
  if (state === "thinking") return "dots";
  if (state === "speaking") return "speaker";
  return "bars";
}

/** How far the pill swells with the voice. Ending pulls in before the reply. */
export function pillScale(state: VoiceState, level: number): number {
  const l = clamp01(level);
  switch (state) {
    case "listening":
      return 1 + 0.14 * l;
    case "typing":
      return 1 + 0.11 * l;
    case "speaking":
      return 1 + 0.1 * l;
    case "ending":
      return 0.94;
    default:
      return 1;
  }
}

/** How bright and wide the room is, 0 to 1. Typing keeps following the voice, a little softer. */
export function roomLevel(state: VoiceState, level: number, turnCue = false): number {
  const l = clamp01(level);
  switch (state) {
    case "idle":
      return 0.08;
    case "listening":
    case "speaking":
      return 0.12 + 0.88 * l;
    case "typing":
      return 0.1 + 0.7 * l;
    case "ending":
      return turnCue ? 0.06 : 0.1 + 0.4 * l;
    case "thinking":
      return 0.26;
  }
}

/** A cheap repeatable wobble in 0..1, so bars differ from each other without Math.random. */
const wobble = (i: number, tick: number) => 0.5 + 0.5 * Math.sin(i * 12.9898 + tick * 1.7 + Math.sin(i * 4.1 + tick * 0.9) * 2);

/** Bar heights in 0..1, centre-weighted. Idle is flat dots; thinking is a slow wave. */
export function barHeights(state: VoiceState, level: number, tick: number, count = 36): number[] {
  const l = clamp01(level);
  return Array.from({ length: count }, (_, i) => {
    const weight = 0.35 + 0.65 * Math.sin((Math.PI * (i + 0.5)) / count);
    switch (state) {
      case "idle":
        return 0.06;
      case "thinking":
        return 0.12 + 0.2 * weight * (0.5 + 0.5 * Math.sin(tick * 0.35 + i * 0.5));
      case "ending":
        return 0.06 + 0.1 * l * weight;
      default:
        return Math.min(1, 0.1 + 0.9 * l * weight * (0.55 + 0.45 * wobble(i, tick)));
    }
  });
}

export type WordTone = "lit" | "next" | "dim";

/** Which words are lit. `progress` is how much of the line has been heard or said, 0 to 1. */
export function wordTones(count: number, progress: number): WordTone[] {
  const lit = Math.round(clamp01(progress) * count);
  return Array.from({ length: count }, (_, i) => (i < lit ? "lit" : i === lit ? "next" : "dim"));
}

export const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean);

/** One step of a pretend voice, for demos: speech-like bursts with gaps. `noise` is 0..1. */
export function speechLevel(prev: number, tick: number, noise: number): number {
  const burst = Math.abs(Math.sin(tick * 0.31) * Math.sin(tick * 0.113 + 1.3));
  const gate = Math.sin(tick * 0.07 + 0.4) > -0.55 ? 1 : 0.12;
  const target = clamp01(burst * (0.55 + 0.6 * noise) * gate);
  return clamp01(prev + (target - prev) * 0.45);
}

/** How far the bright part of the edge ring spreads from the centre, as a half-width in percent. */
export function ringSpread(state: VoiceState, level: number): number {
  const l = state === "typing" ? clamp01(level) * 0.8 : clamp01(level);
  return 6 + 42 * l;
}

/** How strong the ring's halo is, 0 to 1. Typing keeps following the voice, a little softer. */
export const ringGlow = (state: VoiceState, level: number) => (state === "typing" ? clamp01(level) * 0.8 : clamp01(level));
