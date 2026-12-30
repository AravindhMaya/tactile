import type { CSSProperties } from "react";

const FOCUS = "outline-offset-2 outline-(--i-ink) focus-visible:outline-2";

export const ui = {
  muted: "text-current/70",
  primary: `h-11 min-w-0 cursor-pointer truncate rounded-full bg-(--i-ink) px-4 text-[13px] font-medium text-(--i-card) transition-transform active:scale-[0.97] disabled:cursor-default disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`,
  icon: `-mr-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-current/60 transition-colors hover:bg-(--i-soft) hover:text-(--i-ink) ${FOCUS}`,
  close: `-mr-2.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-current/70 transition-colors hover:bg-(--i-soft) hover:text-(--i-ink) ${FOCUS}`,
  quiet: `-mr-2 h-11 shrink-0 cursor-pointer rounded-full px-3 text-[13px] font-medium text-current/70 transition-colors hover:text-(--i-ink) ${FOCUS}`,
  secondary: `h-11 min-w-0 cursor-pointer truncate rounded-full border border-(--i-line) bg-transparent px-4 text-[13px] font-medium transition-[background-color,transform] hover:bg-(--i-soft) active:scale-[0.97] disabled:cursor-default disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100 ${FOCUS}`,
  look: `grid min-h-11 shrink-0 cursor-pointer place-items-center rounded-[10px] disabled:cursor-default ${FOCUS}`,
};

export const EASE = "ease-[cubic-bezier(.2,.9,.25,1)] motion-reduce:transition-none";

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f" },
};

/** Colours come from the page's Tactile tokens, or from `fill` when it is set. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const entries = Object.entries(PALETTE.light).map(([k, v]) => [`--i-${k}`, fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`]);
  return { ...Object.fromEntries(entries), ...(fill && { colorScheme: fill }) } as CSSProperties;
}

/** The width of a sheet in the slot, in px. Anything odd falls back to the default. */
export const SIZE = { min: 16, max: 40, default: 22 };
export const toSize = (size: unknown) => (typeof size === "number" && Number.isFinite(size) ? Math.min(SIZE.max, Math.max(SIZE.min, size)) : SIZE.default);
