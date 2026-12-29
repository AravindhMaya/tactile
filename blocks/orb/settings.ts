// Every look and every number that shapes it. 1 is the designed amount unless noted.

export type OrbLook = "mesh" | "threads" | "silk" | "curtain" | "swarm";
export type OrbColors = [string, string, string];

interface Setting {
  min: number;
  max: number;
  start: number;
  /** The looks it changes. Left out: all of them. */
  looks?: OrbLook[];
}

const FOLDED: OrbLook[] = ["mesh", "threads"];

export const SETTINGS = {
  /** How far the surface folds. */
  depth: { min: 0, max: 2, start: 1, looks: FOLDED },
  /** How fine the folds are. */
  detail: { min: 0.4, max: 2.4, start: 1, looks: FOLDED },
  twist: { min: 0, max: 3, start: 0, looks: FOLDED },
  /** Rows of dots, or lines. */
  density: { min: 40, max: 150, start: 104, looks: FOLDED },
  dotSize: { min: 0.5, max: 2.2, start: 1, looks: ["mesh", "swarm"] },
  /** Colour runs through the surface in veins. 0 is a plain blend. */
  flow: { min: 0, max: 1.5, start: 0, looks: ["mesh", "threads", "swarm"] },
  ribbons: { min: 2, max: 14, start: 8, looks: ["silk"] },
  foldIn: { min: 0, max: 2, start: 1, looks: ["silk"] },
  waves: { min: 1, max: 8, start: 2, looks: ["silk"] },
  sheen: { min: 0, max: 2.5, start: 1, looks: ["silk"] },
  line: { min: 0.3, max: 4, start: 1, looks: ["silk", "curtain"] },
  height: { min: 0, max: 2, start: 1, looks: ["curtain"] },
  layers: { min: 2, max: 40, start: 22, looks: ["curtain"] },
  tightness: { min: 0.4, max: 2.4, start: 1, looks: ["curtain"] },
  glass: { min: 0, max: 2, start: 1, looks: ["curtain"] },
  particles: { min: 1000, max: 14000, start: 7000, looks: ["swarm"] },
  scatter: { min: 0, max: 4, start: 1, looks: ["swarm"] },
  burst: { min: 0.3, max: 1.5, start: 1, looks: ["swarm"] },
  rings: { min: 1, max: 6, start: 3, looks: ["swarm"] },
  tilt: { min: 0, max: 2, start: 1, looks: ["swarm"] },
  ringWidth: { min: 0.2, max: 5, start: 1, looks: ["swarm"] },
  /** Light that spills past the shape, 0 to 1. It rises with the voice. */
  glow: { min: 0, max: 1, start: 0.5 },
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

export const COLORS: OrbColors = ["#6a3dff", "#21b8ff", "#ff3fb4"];
export const LOOKS: OrbLook[] = ["mesh", "threads", "silk", "curtain", "swarm"];
const NAMES = Object.keys(SETTINGS) as SettingName[];
const WHOLE: SettingName[] = ["density", "ribbons", "waves", "layers", "particles", "rings"];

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

/**
 * Colour grading. Every look is painted from three colours, so grading those three
 * grades the whole orb, without another pass on the graphics card.
 * On a light surface pale colours are darkened, or they would vanish.
 */
export function gradeColors(colors: OrbColors | undefined, s: Pick<OrbSettings, "saturation" | "warmth" | "contrast">, dark: boolean): Rgb[] {
  return COLORS.map((fallback, i) => {
    const color = parseHex(colors?.[i]) ?? parseHex(fallback)!;
    const grey = luma(color);
    const heat = [1 + 0.25 * s.warmth, 1 + 0.04 * s.warmth, 1 - 0.25 * s.warmth];
    const graded = color.map((c, k) => {
      const vivid = grey + (c - grey) * s.saturation;
      return Math.min(1, Math.max(0, (vivid * heat[k]! - 0.5) * s.contrast + 0.5));
    }) as Rgb;
    const dim = dark ? 1 : Math.min(1, 0.62 / Math.max(luma(graded), 0.01));
    return graded.map((c) => c * dim) as Rgb;
  });
}
