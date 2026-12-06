import type { CSSProperties } from "react";

const PALETTE = {
  light: { page: "#ffffff", tile: "#f4f4f4", ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#e9e9eb", muted: "#6b6b70" },
  dark: { page: "#0f1011", tile: "#17181a", ink: "#f4f4f4", card: "#202124", line: "#2c2d30", soft: "#2a2b2f", muted: "#9a9aa0" },
} as const;

/** Local colour variables. With no `fill`, they follow Tactile's tokens from a parent. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const out: Record<string, string> = {};
  (Object.keys(PALETTE.light) as Array<keyof typeof PALETTE.light>).forEach((k) => {
    out[`--s-${k}`] = fill ? PALETTE[fill][k] : `var(--tactile-${k}, ${PALETTE.light[k]})`;
  });
  return out as CSSProperties;
}
