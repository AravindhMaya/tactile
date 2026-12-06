import type { CSSProperties } from "react";

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1", muted: "#8a8b8f", ac: "#2f6bff", ac2: "#9a4dff" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f", muted: "#808287", ac: "#6ea8ff", ac2: "#c79bff" },
} as const;

export type Fill = keyof typeof PALETTE;

/** Block-local colours: follow the host's --tactile-* tokens unless `fill` is set. The two accents follow the colour scheme. */
export function tokens(fill?: Fill): CSSProperties {
  const out: Record<string, string> = {};
  for (const k of ["ink", "card", "line", "soft", "muted"] as const) {
    out[`--s-${k}`] = fill ? PALETTE[fill][k] : `var(--tactile-${k}, ${PALETTE.light[k]})`;
  }
  if (fill) {
    out.colorScheme = fill;
    out["--ve-ac"] = PALETTE[fill].ac;
    out["--ve-ac2"] = PALETTE[fill].ac2;
  }
  return out as CSSProperties;
}

export const DEMO = {
  user: "Move my 3pm call to Thursday",
  typed: "Actually, make it Friday",
  reply: "Done. Your call with Maya is now on Friday at 3pm.",
};
