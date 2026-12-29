// Typed access to lib/registry.json, plus helpers to read and write
// a block's tunable props from and to the URL.
import data from "./registry.json";
import changelogData from "./changelog.json";

export type PropValue = string | number | boolean;

/** Optional layout hints: the folding section a control sits in, and values it needs to be shown (a list means any of them). */
type Placement = { section?: string; when?: Record<string, PropValue | PropValue[]> };

/** A switch that changes what the preview shows sits under the preview, not in the side panel. */
export const onStage = (p: BlockProp) => p.control?.kind === "switch" && p.control.stage === true;

export type Control = Placement & (
  | { kind: "switch"; label: string; group?: "effects"; stage?: boolean; /** Sits at the top of the panel, before the presets: the choice the rest depends on. */ lead?: boolean; options: { value: PropValue; label: string; /** Other props this choice brings with it, such as its own colours. */ set?: Record<string, PropValue> }[] }
  | { kind: "level"; label: string; group?: "effects"; min: number; max: number; unit: string; step?: number; /** The range Shuffle picks from. Left out: Shuffle leaves it alone. */ shuffle?: [number, number] }
  | { kind: "color"; label: string; group?: "effects" }
);

export interface BlockProp {
  name: string;
  type: string;
  default: PropValue;
  description: string;
  control?: Control;
}

export interface BlockFile {
  source: string;
  target: string;
  type: string;
}

export interface Preset {
  name: string;
  note: string;
  values: Record<string, PropValue>;
  /** Offered only with these values, as for a control. */
  when?: Placement["when"];
}

export interface ContextScene {
  scene: "chat" | "dialog" | "phone" | "app" | "app-phone";
  title: string;
  description: string;
  props: Record<string, PropValue>;
  /** Scene copy: the user's message (chat), heading and button (dialog), caption (all). */
  lead?: string;
  /** Title and subtitle of the app screen. A dialog uses these for the screen behind it. */
  app?: { title: string; subtitle: string };
  /** Earlier turns, oldest first, so the screen reads as a real product. */
  before?: { role: "user" | "assistant"; text: string }[];
  /** More height, for a block that would not fit the usual frame. */
  tall?: boolean;
  /** What the assistant says just above the block. */
  reply?: string;
  /** The block replaces the reply box, so the screen draws none of its own. */
  composer?: boolean;
  heading?: string;
  caption?: string;
  action?: string;
  /** Sample content for the live scene only. Left out of the copied recipe. */
  demo?: Record<string, unknown>;
}

export interface Block {
  name: string;
  slug: string;
  gesture: Gesture;
  agentState: AgentState;
  /** ISO date the block was added. */
  added: string;
  /** Tile size on the wall. Each block picks its own height, so the wall is uneven. */
  tile: { height: number };
  presets: Preset[];
  /** Show the Feel presets under the preview instead of in the side panel. */
  stageFeel?: boolean;
  contexts: ContextScene[];
  /** A switcher above the scenes that changes one prop and the scene copy, e.g. the domain. */
  contextOptions?: { label: string; prop: string; options: { value: string; label: string; scene: Partial<ContextScene> }[] };
  keyboard: string;
  reducedMotion: string;
  description: string;
  longDescription: string;
  howItWorks: string[];
  free: boolean;
  license: string;
  author: string;
  dependencies: string[];
  component: string;
  /** The block wired to your own data. `usage` shows the demo; this is what a product writes. */
  inApp: string;
  files: BlockFile[];
  props: BlockProp[];
  tokens?: { light: Record<string, string>; dark: Record<string, string>; theme: Record<string, string> };
}

export interface Registry {
  name: string;
  homepage: string;
  blocks: Block[];
}

export const GESTURES = ["Press", "Drag", "Hover", "Type", "Slide", "Loading"] as const;
export type Gesture = (typeof GESTURES)[number];

/** The agent moment a block covers. The wall filters by this. */
export const AGENT_STATES = ["Thinking", "Streaming", "Tool use", "Approval", "Needs input", "Waiting", "Handoff", "Review", "History"] as const;
export type AgentState = (typeof AGENT_STATES)[number];

export interface ChangelogEntry {
  date: string;
  slug: string;
  title: string;
  note: string;
}

/** Newest first. */
export const changelog = [...(changelogData as ChangelogEntry[])].sort((a, b) => b.date.localeCompare(a.date));

export const registry = data as unknown as Registry;
export const blocks = registry.blocks;

export function getBlock(slug: string): Block | undefined {
  return blocks.find((b) => b.slug === slug);
}

export type Values = Record<string, PropValue>;

/** Props that have a control, i.e. can be tuned on the block page. */
export function tunableProps(block: Block): (BlockProp & { control: Control })[] {
  return block.props.filter((p): p is BlockProp & { control: Control } => Boolean(p.control));
}

/** Whether the current values meet a condition: some controls and presets only apply to one look or form. */
export const fits = (when: Placement["when"], values: Values) =>
  Object.entries(when ?? {}).every(([k, v]) => (Array.isArray(v) ? v.includes(values[k] as never) : values[k] === v));

export const isShown = (p: { control: Control }, values: Values) => fits(p.control.when, values);
export const shownPresets = (block: Block, values: Values) => block.presets.filter((preset) => fits(preset.when, values));

/** New values for the controls on show, within the range each one allows, plus the colours of one of the presets. Null if the block has none. */
export function shuffleValues(block: Block, values: Values, random: () => number = Math.random): Values | null {
  const next: Values = {};
  for (const { name, control } of tunableProps(block).filter((p) => isShown(p, values))) {
    if (control.kind !== "level" || !control.shuffle) continue;
    const [low, high] = control.shuffle;
    const step = control.step ?? 1;
    next[name] = +(Math.round((low + random() * (high - low)) / step) * step).toFixed(2);
  }
  if (Object.keys(next).length === 0) return null;
  const presets = shownPresets(block, values);
  const preset = presets[Math.floor(random() * presets.length)];
  for (const p of tunableProps(block)) if (p.control.kind === "color" && preset?.values[p.name] !== undefined) next[p.name] = preset.values[p.name]!;
  return next;
}

export function defaultValues(block: Block): Values {
  return Object.fromEntries(tunableProps(block).map((p) => [p.name, p.default]));
}

function encode(value: PropValue): string {
  if (typeof value === "boolean") return value ? "on" : "off";
  return String(value);
}

function decode(prop: BlockProp & { control: Control }, raw: string): PropValue | undefined {
  const c = prop.control;
  if (c.kind === "level") {
    const n = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(n)) return undefined;
    const step = c.step ?? 1;
    return +(Math.round(Math.min(c.max, Math.max(c.min, n)) / step) * step).toFixed(2);
  }
  if (c.kind === "color") return /^#[0-9a-f]{6}$/i.test(raw) ? raw : undefined;
  const match = c.options.find((o) => encode(o.value) === raw.toLowerCase() || String(o.value) === raw);
  return match?.value;
}

/** Read tunable values from URL params; anything missing or invalid falls back to the default. */
export function valuesFromParams(block: Block, params: URLSearchParams): Values {
  const values = defaultValues(block);
  for (const prop of tunableProps(block)) {
    const raw = params.get(prop.name);
    if (raw === null) continue;
    const v = decode(prop, raw);
    if (v === undefined) continue;
    if (prop.control.kind === "switch") Object.assign(values, prop.control.options.find((o) => o.value === v)?.set);
    values[prop.name] = v;
  }
  return values;
}

export function hasAnyParam(block: Block, params: URLSearchParams): boolean {
  return tunableProps(block).some((p) => params.has(p.name));
}

/** "fill=light&stroke=off&bounce=45…" in registry order. */
export function valuesToQuery(block: Block, values: Values): string {
  const params = new URLSearchParams();
  for (const prop of tunableProps(block)) params.set(prop.name, encode(values[prop.name] ?? prop.default));
  return params.toString();
}

/** JSX props string for a usage example, e.g. `fill="dark" stroke bounce={60}`. */
export function valuesToJsx(block: Block, values: Values): string {
  return tunableProps(block)
    .map((prop) => {
      const v = values[prop.name] ?? prop.default;
      if (typeof v === "boolean") return v ? prop.name : `${prop.name}={false}`;
      if (typeof v === "number") return `${prop.name}={${v}}`;
      return `${prop.name}="${v}"`;
    })
    .join(" ");
}

/** Slugs the visitor saved. */
export const BENCH_KEY = "tactile:bench";
export const SAVED_KEY = "tactile:saved";

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Turn a registry value into a JSX attribute: `compact`, `fill="dark"`, `bounce={60}`. */
export function propToJsx(name: string, value: PropValue): string {
  if (typeof value === "boolean") return value ? name : `${name}={false}`;
  if (typeof value === "number") return `${name}={${value}}`;
  return `${name}="${value}"`;
}

/** Days since a block was added, for the "New" marker (new for 7 days). */
export function isNew(block: Block, now = new Date()): boolean {
  const added = new Date(`${block.added}T00:00:00`);
  return (now.getTime() - added.getTime()) / 86_400_000 < 7;
}
