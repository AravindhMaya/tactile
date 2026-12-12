import type { CSSProperties } from "react";

const FOCUS = "outline-offset-2 outline-(--f-ink) focus-visible:outline-2";
const PILL = `inline-flex h-12 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-5 text-sm font-medium transition-[background-color,transform] active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`;

export const ui = {
  focus: FOCUS,
  primary: `${PILL} bg-(--f-ink) text-(--f-card)`,
  secondary: `inline-flex h-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full bg-(--f-soft) px-3.5 text-[13px] font-medium transition-colors hover:bg-(--f-line) ${FOCUS}`,
  ghost: `inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-full px-4 text-[13px] font-medium text-current/60 transition-colors hover:text-(--f-ink) ${FOCUS}`,
  chip: `inline-flex min-h-11 max-w-full cursor-pointer items-center gap-1.5 rounded-full py-1.5 text-left [overflow-wrap:anywhere] border border-(--f-line) bg-(--f-card) px-4 text-sm transition-[background-color,transform] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`,
  chipOn: "border-(--f-ink) bg-(--f-ink) text-(--f-card)",
  muted: "text-current/60",
  warn: "text-[light-dark(#8a5a00,#f0b44c)]",
};

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f" },
};

/** Colours come from the page's Tactile tokens, or from `fill` when it is set. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const entries = Object.entries(PALETTE.light).map(([k, v]) => [`--f-${k}`, fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`]);
  return { ...Object.fromEntries(entries), ...(fill && { colorScheme: fill }) } as CSSProperties;
}
