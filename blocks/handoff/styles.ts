import type { CSSProperties } from "react";

const FOCUS = "outline-offset-2 outline-(--h-ink) focus-visible:outline-2";
const PILL = `inline-flex h-11 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-4 text-[13px] font-medium transition-[background-color,transform] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`;

export const ui = {
  focus: FOCUS,
  primary: `${PILL} bg-(--h-ink) text-(--h-card)`,
  soft: `${PILL} bg-(--h-soft) hover:bg-(--h-line)`,
  muted: "text-current/60",
  card: "border border-(--h-line) bg-(--h-card)",
};

/** A helper's own colour, used for its dot and progress so its result can be traced. */
export const HUES = ["#5b8def", "#2fbf8f", "#e0699b", "#2ab3c0"] as const;
export const ASK = "light-dark(#9a6200,#f0b44c)";
export const FAIL = "light-dark(#c0362f,#ff7b72)";

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f" },
};

/** Colours come from the page's Tactile tokens, or from `fill` when it is set. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const entries = Object.entries(PALETTE.light).map(([k, v]) => [`--h-${k}`, fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`]);
  return { ...Object.fromEntries(entries), ...(fill && { colorScheme: fill }) } as CSSProperties;
}
