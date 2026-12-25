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

/** Bright enough for borders, dots and bars. */
export const FAIL = "#ef4444";
export const DONE = "#00b874";
/** The same red, dark or light enough to read as text. */
export const FAIL_TEXT = "light-dark(#b42318,#ff8a80)";

/** A helper's own colour, for its dot, its progress and its card when highlighted. No red or amber, so none looks like a problem. */
export const HUES = ["#3b82f6", "#22c3b5", "#c26bf0", "#e0609f", "#6366f1", "#22b8e0", "#9b8afb"] as const;
export const hueAt = (i: number) => HUES[i % HUES.length]!;

/** The words asking for you, marked in that helper's colour. Lightened so the dark text stays readable. */
export const mark = (hue: string): CSSProperties => ({ background: `color-mix(in srgb, ${hue} 70%, #fff)`, color: "#111", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" });
export const MARK = "rounded-[8px] px-2 py-0.5 font-semibold";

const PALETTE = {
  light: { ink: "#111111", card: "#ffffff", line: "#e3e3e5", soft: "#f0f0f1" },
  dark: { ink: "#ffffff", card: "#202124", line: "#34363a", soft: "#2a2b2f" },
};

/** Colours come from the page's Tactile tokens, or from `fill` when it is set. */
export function tokens(fill?: "light" | "dark"): CSSProperties {
  const entries = Object.entries(PALETTE.light).map(([k, v]) => [`--h-${k}`, fill ? PALETTE[fill][k as keyof typeof PALETTE.light] : `var(--tactile-${k}, ${v})`]);
  return { ...Object.fromEntries(entries), ...(fill && { colorScheme: fill }) } as CSSProperties;
}
