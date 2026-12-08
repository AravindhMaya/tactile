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

/**
 * The block's files are installed side by side in one folder, so rewrite
 * project-alias imports ("@/components/X", "@/lib/X") to relative ones.
 */
function rewriteImports(code, block) {
  const targets = new Map(block.files.map((f) => [f.source.replace(/\.tsx?$/, ""), f.target]));
  // Apps without allowImportingTsExtensions reject "./x.ts", so drop the extension.
  const bare = code.replace(/(from "\.{1,2}\/[^"]+?)\.tsx?"/g, '$1"');
  return bare.replace(/from "@\/([^"]+)"/g, (match, spec) => {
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

// A plain-text index for AI coding assistants.
const home = source.homepage;
writeFileSync(
  join(root, "public/llms.txt"),
  [
    "# Interactive React components for AI products",
    "",
    "Copy-in components for React 19 and Tailwind CSS v4. Install with `npx shadcn@latest add <json url>`.",
    "Each block's JSON holds every source file. Use the \"In your app\" example: the block page demo runs on sample data.",
    "",
    ...source.blocks.flatMap((b) => [`## ${b.name} (${b.agentState})`, b.description, `Install: ${home}/r/${b.slug}.json`, "", "```tsx", b.inApp, "```", ""]),
  ].join("\n"),
);

console.log(
  `registry: wrote ${relative(root, outDir)}/registry.json and ${source.blocks.length} block file(s)`,
);
