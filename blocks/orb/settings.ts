// Every look and every number that shapes it. 1 is the designed amount unless noted.

export type OrbTheme = "glow" | "plain" | "gradient" | "clay";
/** The looks inside Glow. */
export type OrbLook = "mesh" | "threads" | "silk" | "curtain" | "swarm";
/** The patterns inside Plain. */
export type OrbPattern = "drift" | "fold" | "tide";
/** What gets drawn: a look of Glow, a pattern of Plain, or a theme with one form. */
export type OrbKind = OrbLook | OrbPattern | "gradient" | "clay";
/** Three or four hex colours. The fourth is used by Gradient and Clay. */
export type OrbColors = string[];

export const THEMES: Record<OrbTheme, { kinds: OrbKind[]; colors: OrbColors }> = {
  glow: { kinds: ["mesh", "threads", "silk", "curtain", "swarm"], colors: ["#6a3dff", "#21b8ff", "#ff3fb4", "#ffffff"] },
  plain: { kinds: ["drift", "fold", "tide"], colors: ["#f4633a", "#ffa277", "#ffe9dc", "#ffffff"] },
  gradient: { kinds: ["gradient"], colors: ["#ff4d3a", "#ff94b8", "#ffe3c2", "#ffb23e"] },
  clay: { kinds: ["clay"], colors: ["#e07a52", "#f2c9a6", "#b06a55", "#ffd9b8"] },
};

export const toTheme = (theme: unknown): OrbTheme => (typeof theme === "string" && Object.hasOwn(THEMES, theme) ? (theme as OrbTheme) : "glow");

/** The form to draw. An unknown look or pattern falls back to the first of its theme. */
export function toKind(theme: OrbTheme, look?: unknown, pattern?: unknown): OrbKind {
  const { kinds } = THEMES[theme];
  const wanted = theme === "plain" ? pattern : look;
  return kinds.find((kind) => kind === wanted) ?? kinds[0]!;
}

interface Setting {
  min: number;
  max: number;
  start: number;
  /** The forms it changes. Left out: all of them. */
  kinds?: OrbKind[];
}

const FOLDED: OrbKind[] = ["mesh", "threads"];
const GLOWS = THEMES.glow.kinds;
const FLOWS: OrbKind[] = [...THEMES.plain.kinds, "gradient"];

export const SETTINGS = {
  /** How far the surface folds. */
  depth: { min: 0, max: 2, start: 1, kinds: FOLDED },
  /** How fine the folds are. */
  detail: { min: 0.4, max: 2.4, start: 1, kinds: FOLDED },
  twist: { min: 0, max: 3, start: 0, kinds: FOLDED },
  /** Rows of dots, or lines. */
  density: { min: 40, max: 150, start: 104, kinds: FOLDED },
  dotSize: { min: 0.5, max: 2.2, start: 1, kinds: ["mesh", "swarm"] },
  /** Colour runs through the surface in veins. 0 is a plain blend. */
  flow: { min: 0, max: 1.5, start: 0, kinds: ["mesh", "threads", "swarm"] },
  ribbons: { min: 2, max: 14, start: 8, kinds: ["silk"] },
  foldIn: { min: 0, max: 2, start: 1, kinds: ["silk"] },
  waves: { min: 1, max: 8, start: 2, kinds: ["silk"] },
  sheen: { min: 0, max: 2.5, start: 1, kinds: ["silk"] },
  line: { min: 0.3, max: 4, start: 1, kinds: ["silk", "curtain"] },
  height: { min: 0, max: 2, start: 1, kinds: ["curtain"] },
  layers: { min: 2, max: 40, start: 22, kinds: ["curtain"] },
  tightness: { min: 0.4, max: 2.4, start: 1, kinds: ["curtain"] },
  glass: { min: 0, max: 2, start: 1, kinds: ["curtain"] },
  particles: { min: 1000, max: 14000, start: 7000, kinds: ["swarm"] },
  scatter: { min: 0, max: 4, start: 1, kinds: ["swarm"] },
  burst: { min: 0.3, max: 1.5, start: 1, kinds: ["swarm"] },
  rings: { min: 1, max: 6, start: 3, kinds: ["swarm"] },
  tilt: { min: 0, max: 2, start: 1, kinds: ["swarm"] },
  ringWidth: { min: 0.2, max: 5, start: 1, kinds: ["swarm"] },
  /** How gently the tones meet. */
  softness: { min: 0.2, max: 1.8, start: 1, kinds: FLOWS },
  /** How often the tones turn. Lower is broader and calmer. */
  swirl: { min: 0.4, max: 2, start: 1, kinds: FLOWS },
  colorCount: { min: 2, max: 4, start: 3, kinds: ["gradient"] },
  /** Print grain. 0 is smooth. */
  grain: { min: 0, max: 1, start: 0, kinds: ["gradient"] },
  /** How far voices press into the clay and push it out. */
  press: { min: 0, max: 1.6, start: 1, kinds: ["clay"] },
  lumps: { min: 0, max: 3, start: 1, kinds: ["clay"] },
  /** How often the two clays alternate. 0 is one clay. */
  stripes: { min: 0, max: 2, start: 1, kinds: ["clay"] },
  shadow: { min: 0, max: 1.5, start: 1, kinds: ["clay"] },
  /** Light that spills past the shape, 0 to 1. It rises with the voice. */
  glow: { min: 0, max: 1, start: 0.5, kinds: GLOWS },
  speed: { min: 0, max: 2.5, start: 1 },
  /** How hard the voice level moves the shape. */
  reactivity: { min: 0, max: 2, start: 1 },
  /** Another number, another shape from the same settings. */
  seed: { min: 0, max: 99, start: 0 },
  saturation: { min: 0, max: 2, start: 1 },
  /** -1 cool, 1 warm. */
  warmth: { min: -1, max: 1, start: 0 },
  contrast: { min: 0.5, max: 1.5, start: 1 },
} satisfies Record<string, Setting>;

export type SettingName = keyof typeof SETTINGS;
export type OrbSettings = Record<SettingName, number>;

const NAMES = Object.keys(SETTINGS) as SettingName[];
const WHOLE: SettingName[] = ["density", "ribbons", "waves", "layers", "particles", "rings", "colorCount"];

/** Fills the gaps and pulls anything out of range back in, so a bad value never reaches the graphics card. */
export function resolveSettings(given: Partial<OrbSettings>): OrbSettings {
  return Object.fromEntries(
    NAMES.map((name) => {
      const { min, max, start } = SETTINGS[name];
      const raw = given[name];
      const value = typeof raw === "number" && Number.isFinite(raw) ? Math.min(max, Math.max(min, raw)) : start;
      return [name, WHOLE.includes(name) ? Math.round(value) : value];
    }),
  ) as OrbSettings;
}

type Rgb = [number, number, number];

/** "#rgb" or "#rrggbb" to 0..1. Null for anything else. */
export function parseHex(color: unknown): Rgb | null {
  if (typeof color !== "string") return null;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color);
  const full = short ? `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}` : color;
  const hex = /^#([0-9a-f]{6})$/i.exec(full);
  if (!hex) return null;
  const n = parseInt(hex[1]!, 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const luma = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** The four colours to paint with: yours where they are valid, the theme's own for the rest. */
export const pickColors = (theme: OrbTheme, given?: OrbColors): string[] => THEMES[theme].colors.map((own, i) => (parseHex(given?.[i]) ? given![i]! : own));

/**
 * Colour grading. Every form is painted from a few colours, so grading those
 * grades the whole orb, without another pass on the graphics card.
 * Glow on a light surface is ink, not light: pale colours are darkened there, or they would vanish.
 */
export function gradeColors(theme: OrbTheme, given: OrbColors | undefined, s: Pick<OrbSettings, "saturation" | "warmth" | "contrast">, dark: boolean): Rgb[] {
  const heat = [1 + 0.25 * s.warmth, 1 + 0.04 * s.warmth, 1 - 0.25 * s.warmth];
  return pickColors(theme, given).map((hex) => {
    const color = parseHex(hex)!;
    const grey = luma(color);
    const graded = color.map((c, k) => {
      const vivid = grey + (c - grey) * s.saturation;
      return Math.min(1, Math.max(0, (vivid * heat[k]! - 0.5) * s.contrast + 0.5));
    }) as Rgb;
    const dim = dark || theme !== "glow" ? 1 : Math.min(1, 0.62 / Math.max(luma(graded), 0.01));
    return graded.map((c) => c * dim) as Rgb;
  });
}
