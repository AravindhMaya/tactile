import type { CSSProperties } from "react";

export type Fill = "light" | "dark";
export type Tone = "mono" | "blue" | "mint" | "amber";
export type Highlight = "glide" | "spotlight" | "marker" | "aurora" | "tracer";

const BASE = {
  light: { ink: "#111111", muted: "#686a6e", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1", page: "#ffffff" },
  dark: { ink: "#ffffff", muted: "#9c9ea3", card: "#202124", line: "#34363a", soft: "#2a2b2f", page: "#0f1011" },
} as const;

/** Highlight colour and a second hue for Aurora, per scheme. Mono follows the ink. */
export const TONES: Record<Tone, Record<Fill, { hl: string; hl2: string }>> = {
  mono: { light: { hl: "#111111", hl2: "#686a6e" }, dark: { hl: "#ffffff", hl2: "#9c9ea3" } },
  blue: { light: { hl: "#2f6bff", hl2: "#00a3c4" }, dark: { hl: "#6ea8ff", hl2: "#5fd4e8" } },
  mint: { light: { hl: "#0f9b72", hl2: "#2f6bff" }, dark: { hl: "#4fd1a5", hl2: "#6ea8ff" } },
  amber: { light: { hl: "#d97a00", hl2: "#e5484d" }, dark: { hl: "#f5b54a", hl2: "#ff8a7a" } },
};

/** The colour a voice light should use while this reply is spoken, so the reply and the light read as one voice. */
export function voiceColor(tone: Tone, fill: Fill = "light"): string {
  const f = fill === "dark" ? "dark" : "light";
  if (tone === "mono") return f === "dark" ? "#d4d4d8" : "#3c4048";
  return (TONES[tone] ?? TONES.amber)[f].hl;
}

/**
 * Local colour variables. With no `fill`, base colours follow Tactile's tokens from a parent
 * and the highlight uses its light-scheme colour.
 */
export function tokens(given: Fill | undefined, tone: Tone): CSSProperties {
  const fill = given === "light" || given === "dark" ? given : undefined;
  const out: Record<string, string> = {};
  (Object.keys(BASE.light) as Array<keyof typeof BASE.light>).forEach((k) => {
    out[`--ta-${k}`] = fill ? BASE[fill][k] : `var(--tactile-${k}, ${BASE.light[k]})`;
  });
  const t = (TONES[tone] ?? TONES.amber)[fill ?? "light"];
  const mono = tone === "mono";
  out["--ta-hl"] = mono ? "var(--ta-ink)" : t.hl;
  out["--ta-hl2"] = mono ? "var(--ta-muted)" : t.hl2;
  // The pill behind a word, and a coloured word mixed toward the ink so it stays readable on white.
  out["--ta-wash"] = mono ? "color-mix(in srgb, var(--ta-ink) 9%, transparent)" : `color-mix(in srgb, ${t.hl} 18%, transparent)`;
  out["--ta-word"] = mono ? "var(--ta-ink)" : `color-mix(in srgb, ${t.hl} 72%, var(--ta-ink))`;
  return out as CSSProperties;
}
