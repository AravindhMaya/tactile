const FOCUS = "outline-offset-2 outline-(--a-ink) focus-visible:outline-2";
const PILL = `inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors disabled:cursor-default disabled:opacity-40 @md:h-10 ${FOCUS}`;

export const ui = {
  focus: FOCUS,
  primary: `${PILL} bg-(--a-ink) text-(--a-card)`,
  secondary: `${PILL} border border-(--a-line) hover:bg-(--a-soft)`,
  muted: "text-current/60",
  warn: "text-[light-dark(#8a5a00,#f0b44c)]",
};
