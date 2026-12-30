import type { CSSProperties } from "react";

const FOCUS = "outline-offset-2 outline-(--s-ink) focus-visible:outline-2";

export const ui = {
  primary: `h-11 shrink-0 cursor-pointer rounded-full bg-(--s-ink) px-4 text-[13px] font-medium whitespace-nowrap text-(--s-card) transition-transform active:scale-[0.97] disabled:cursor-default disabled:bg-(--s-soft) disabled:text-current/70 motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`,
  quiet: `h-11 cursor-pointer rounded-full px-3 text-[13px] text-current/70 transition-colors hover:bg-(--s-soft) hover:text-(--s-ink) motion-reduce:transition-none ${FOCUS}`,
  icon: `-mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-current/60 transition-colors hover:bg-(--s-soft) hover:text-(--s-ink) ${FOCUS}`,
  muted: "text-current/70",
};

export const GLIDE = "duration-[450ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none";

/** The one colour: it is your turn. */
export const TURN = "light-dark(#b84300,#ff9a52)";

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f" },
};

/** Colours come from the page's Tactile tokens, or from `fill` when it is set. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const entries = Object.entries(PALETTE.light).map(([k, v]) => [`--s-${k}`, fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`]);
  return { ...Object.fromEntries(entries), ...(fill && { colorScheme: fill }) } as CSSProperties;
}
