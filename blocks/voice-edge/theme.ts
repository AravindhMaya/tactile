import type { CSSProperties } from "react";

const PALETTE = {
  light: { page: "#ffffff", ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1", muted: "#686a6e" },
  dark: { page: "#0f1011", ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f", muted: "#9c9ea3" },
} as const;

/** Local colour variables. With no `fill`, they follow Tactile's tokens from a parent. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const out: Record<string, string> = {};
  (Object.keys(PALETTE.light) as Array<keyof typeof PALETTE.light>).forEach((k) => {
    out[`--s-${k}`] = fill ? PALETTE[fill][k] : `var(--tactile-${k}, ${PALETTE.light[k]})`;
  });
  return out as CSSProperties;
}
