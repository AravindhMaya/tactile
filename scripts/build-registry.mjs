// Builds the public shadcn-compatible registry from lib/registry.json.
//   public/r/registry.json  – every block, without file contents
//   public/r/<slug>.json    – one block, with file contents, ready for `npx shadcn add`
// Runs automatically before `npm run dev` and `npm run build`.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = JSON.parse(readFileSync(join(root, "lib/registry.json"), "utf8"));
const outDir = join(root, "public/r");
mkdirSync(outDir, { recursive: true });

const ITEM_SCHEMA = "https://ui.shadcn.com/schema/registry-item.json";
const REGISTRY_SCHEMA = "https://ui.shadcn.com/schema/registry.json";

// Shared range-input styles that Tick's sliders use.
const RANGE_CSS = {
  ".tick-range": {
    "-webkit-appearance": "none",
    appearance: "none",
    width: "100%",
    height: "24px",
    background: "transparent",
    cursor: "pointer",
  },
  ".tick-range::-webkit-slider-runnable-track": {
    height: "4px",
    "border-radius": "999px",
    background: "linear-gradient(to right, var(--tactile-ink) var(--fill, 50%), var(--tactile-line) var(--fill, 50%))",
  },
  ".tick-range::-webkit-slider-thumb": {
    "-webkit-appearance": "none",
    width: "18px",
    height: "18px",
    "margin-top": "-7px",
    "border-radius": "50%",
    background: "var(--tactile-card)",
    border: "2px solid var(--tactile-ink)",
  },
  ".tick-range::-moz-range-track": { height: "4px", "border-radius": "999px", background: "var(--tactile-line)" },
  ".tick-range::-moz-range-progress": { height: "4px", "border-radius": "999px", background: "var(--tactile-ink)" },
  ".tick-range::-moz-range-thumb": {
    width: "14px",
    height: "14px",
    "border-radius": "50%",
    background: "var(--tactile-card)",
    border: "2px solid var(--tactile-ink)",
  },
  ".tactile-compact .tick-display": { "--tick-digit-size": "min(36px, 8vw)" },
  '.tactile-compact [aria-label="Mode"] button > span': {
    position: "absolute",
    width: "1px",
    height: "1px",
    overflow: "hidden",
    "clip-path": "inset(50%)",
    "white-space": "nowrap",
  },
  '.tactile-compact [aria-label="Mode"] button': { "padding-inline": "18px" },
  "@media (max-width: 520px)": {
    '.tick-root [aria-label="Mode"] button > span': {
      position: "absolute",
      width: "1px",
      height: "1px",
      overflow: "hidden",
      "clip-path": "inset(50%)",
      "white-space": "nowrap",
    },
    '.tick-root [aria-label="Mode"] button': { "padding-inline": "18px" },
  },
};

/**
 * The block's files are installed side by side in one folder, so rewrite
 * project-alias imports ("@/components/X", "@/lib/X") to relative ones.
 */
function rewriteImports(code, block) {
  const targets = new Map(block.files.map((f) => [f.source.replace(/\.tsx?$/, ""), f.target]));
  return code.replace(/from "@\/([^"]+)"/g, (match, spec) => {
    const target = targets.get(spec);
    if (!target) return match;
    return `from "./${posix.basename(target).replace(/\.(tsx?)$/, "")}"`;
  });
}

const prefix = (vars) => Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v]));

function buildItem(block, withContent) {
  const item = {
    $schema: ITEM_SCHEMA,
    name: block.slug,
    type: "registry:block",
    title: block.name,
    description: block.description,
    author: block.author,
    dependencies: block.dependencies,
    files: block.files.map((f) => {
      const file = { path: `registry/${block.slug}/${posix.basename(f.target)}`, type: f.type, target: f.target };
      if (withContent) file.content = rewriteImports(readFileSync(join(root, f.source), "utf8"), block);
      return file;
    }),
    meta: { agentState: block.agentState, gesture: block.gesture, added: block.added, free: block.free, license: block.license },
  };
  if (withContent && block.tokens) {
    // Tokens go in as plain rules so they also work under data-theme on any element;
    // only the Tailwind colour names go through cssVars.theme.
    item.cssVars = { theme: block.tokens.theme };
    item.css = {
      ':root, [data-theme="light"]': { ...prefix(block.tokens.light), "color-scheme": "light" },
      '[data-theme="dark"]': { ...prefix(block.tokens.dark), "color-scheme": "dark" },
      ...(block.slug === "tick" ? RANGE_CSS : {}),
    };
  }
  return item;
}

for (const block of source.blocks) {
  writeFileSync(join(outDir, `${block.slug}.json`), JSON.stringify(buildItem(block, true), null, 2) + "\n");
}

const registry = {
  $schema: REGISTRY_SCHEMA,
  name: source.name,
  homepage: source.homepage,
  items: source.blocks.map((b) => buildItem(b, false)),
};
writeFileSync(join(outDir, "registry.json"), JSON.stringify(registry, null, 2) + "\n");

console.log(
  `registry: wrote ${relative(root, outDir)}/registry.json and ${source.blocks.length} block file(s)`,
);
