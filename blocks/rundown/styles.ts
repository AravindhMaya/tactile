import type { CSSProperties } from "react";

const FOCUS = "outline-offset-2 outline-(--r-ink) focus-visible:outline-2";
const PILL = `h-11 min-w-0 flex-auto cursor-pointer truncate rounded-full px-4 text-[13px] font-medium transition-[background-color,transform] active:scale-[0.97] disabled:cursor-default disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`;

export const ui = {
  primary: `${PILL} bg-(--r-ink) text-(--r-card)`,
  soft: `${PILL} bg-(--r-soft) hover:bg-(--r-line)`,
  icon: `-mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-current/60 transition-colors hover:bg-(--r-soft) hover:text-(--r-ink) ${FOCUS}`,
  muted: "text-current/70",
  row: "rounded-[12px] outline-offset-2 outline-(--r-ink) focus-visible:outline-2",
  // The same lifted surface as AI running status, so one can follow the other.
  card: "border border-(--r-line) bg-(--r-card) shadow-[0_10px_24px_-10px_light-dark(rgba(0,0,0,0.16),rgba(0,0,0,0.65)),0_1px_2px_light-dark(rgba(0,0,0,0.06),rgba(0,0,0,0.3))]",
};

export const EASE = "ease-[cubic-bezier(.2,.9,.25,1)] motion-reduce:transition-none";

export const DONE = "#00b874";
export const OLD = "light-dark(#b42318,#ff8a80)";
export const NEW = "light-dark(#0b6b45,#5fd6a2)";

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f" },
};

/** Colours come from the page's Tactile tokens, or from `fill` when it is set. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const entries = Object.entries(PALETTE.light).map(([k, v]) => [`--r-${k}`, fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`]);
  return { ...Object.fromEntries(entries), ...(fill && { colorScheme: fill }) } as CSSProperties;
}
