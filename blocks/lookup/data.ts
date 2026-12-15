import type { CSSProperties } from "react";

export interface LookupMessage {
  id: string;
  role: "user" | "assistant";
  /** Plain text. Blank lines separate paragraphs. */
  text: string;
}

export const DEMO_MESSAGES: LookupMessage[] = [
  { id: "q1", role: "user", text: "How can I make this interface feel instant without making it feel unreliable?" },
  {
    id: "a1",
    role: "assistant",
    text: "Start with optimistic updates. The interface reflects the action right away, then reconciles with the server when the real response arrives.\n\nKeep the pending state visible and reversible. A small status cue, a sensible timeout and a clear recovery path give people confidence.",
  },
];

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1", muted: "#686a6e" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f", muted: "#9c9ea3" },
} as const;

export type Fill = keyof typeof PALETTE;

/** Block-local colours: follow the host's --tactile-* tokens unless `fill` is set. */
export function tokens(fill?: Fill): CSSProperties {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(PALETTE.light)) {
    out[`--s-${k}`] = fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`;
  }
  if (fill) out.colorScheme = fill;
  return out as CSSProperties;
}

/** Soft lift for floating cards. light-dark() follows the nearest colour-scheme. */
export const SHADOW = "shadow-[0_10px_24px_-10px_light-dark(rgba(0,0,0,0.16),rgba(0,0,0,0.65)),0_1px_2px_light-dark(rgba(0,0,0,0.06),rgba(0,0,0,0.3))]";
