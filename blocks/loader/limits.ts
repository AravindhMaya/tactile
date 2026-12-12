/** Whole pixels between 16 and 160. Anything else (NaN, negative, huge) falls back to the default. */
export const toSize = (value: unknown, fallback = 80): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(160, Math.max(16, Math.round(value))) : fallback;

/** Seconds for one loop, between 0.4 and 6. */
export const toSpeed = (value: unknown, fallback = 1.4): number =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(6, Math.max(0.4, value)) : fallback;

/** chase: dots circle a loop. tumble: the same loop turns a quarter at a time. tether: dots swing on threads from a still centre. */
export const FORMS = ["chase", "tumble", "tether"] as const;
export type LoaderForm = (typeof FORMS)[number];
export const toForm = (value: unknown): LoaderForm => (FORMS.includes(value as LoaderForm) ? (value as LoaderForm) : "chase");
