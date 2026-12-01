# Tactile

**Interactive components for AI products.**

Tactile is a catalog of small, hands-on React components ("blocks"). There are three places to meet one:

- **The wall** (`/`): every block, live and playable, with search by name and a filter by gesture (Press, Drag, Hover, Type, Slide, Loading).
- **The block page** (`/blocks/<slug>`): a large live stage with a control panel. Every control updates the block instantly *and* the URL (`/blocks/tick?bounce=45&stagger=45…`), so a tuned block can be shared or reloaded. Switch to **Code** for install, usage, every source file and how it works, each with a Copy button.
- **The registry** (`/r/registry.json`, `/r/<slug>.json`): shadcn-compatible JSON, so a block can be installed with one command.

Block #1 is **Tick**, a simple digital time counter (Clock / Stopwatch / Timer with rolling, draggable digits).

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. `npm run dev` and `npm run build` regenerate `public/r/` from `lib/registry.json` first (`npm run registry` does it on its own). It deploys to Vercel as-is.

## Install Tick in your own app

Requirements: React 19 (Next.js App Router works as-is), Tailwind CSS v4, the `@/*` import alias.

**With shadcn**

```bash
npx shadcn@latest add https://tactile.dev/r/tick.json
```

This installs `motion` and `lucide-react`, writes five files to `components/tick/`, and adds the `--tactile-*` tokens and Tailwind colour names to your global CSS.

**By hand**

1. `npm install motion lucide-react`
2. Open `/blocks/tick`, switch to **Code**, and copy each file into `components/tick/` (`Tick.tsx`, `DigitalCounter.tsx`, `DigitalCounter.css`, `Controls.tsx`, `time.ts`).
3. Add the tokens to your global CSS. **Copy prompt** on the block page gives you all of it in one go: licence, file paths, install command, every file and the CSS. You can paste it into an AI coding assistant.
4. Use it:

```tsx
import Tick from "@/components/tick/Tick";

export default function Page() {
  return <Tick fill="light" bounce={45} stagger={45} />;
}
```

To match your design system, point the tokens at your own variables, e.g. `--tactile-ink: var(--foreground)`. Dark mode follows `data-theme="dark"` on any ancestor.

## Add a second block

1. **Copy Tick's folder pattern.** Create `blocks/<slug>/` with the component (`<Name>.tsx`, default export, `"use client"`) and a `README.md` (props, usage, install). Read colours from the `--tactile-*` tokens.
2. **Add one registry entry** to `lib/registry.json`: `name`, `slug`, `gesture`, `description`, `longDescription`, `howItWorks`, `free`, `license`, `author`, `dependencies`, `component`, the `files` to ship (`source` in this repo, `target` in the user's app), and `props` with defaults. Give a prop a `control` (`{ "kind": "switch", "options": […] }` or `{ "kind": "level", "min", "max", "unit" }`) and it appears on the block page and in the URL automatically.
3. **Register the live component** with one line in `blocks/index.ts`: `<slug>: <Name>,`.

That's it: the wall card, the block page, the props table, the code view, Copy prompt and `public/r/<slug>.json` all come from those.

## Project layout

```
app/
  page.tsx               the wall
  blocks/[slug]/page.tsx block page (one static page per registry entry)
  bench/page.tsx         placeholder canvas; "Add to bench" saves to localStorage
  docs/page.tsx          install guide
  layout.tsx, globals.css  --tactile-* tokens, light + dark
blocks/
  index.ts               slug -> live component
  tick/Tick.tsx          the Tick block (the old standalone page, now a component)
  tick/README.md
components/
  DigitalCounter.tsx/.css, Controls.tsx   Tick's display and controls
  BlockCard.tsx, BlockView.tsx, CodeView.tsx, ControlsPanel.tsx, CopyButton.tsx, SiteHeader.tsx, Wall.tsx, BenchList.tsx
lib/
  registry.json          the source of truth for every block
  blocks.ts              typed registry + URL <-> props helpers
  prompt.ts              builds the Copy prompt text
  time.ts                Tick's time helpers
scripts/build-registry.mjs   writes public/r/registry.json and public/r/<slug>.json
```

Not in v1: accounts, payments, a database, an MCP server, sound or finds libraries. The Bench is a placeholder that only remembers blocks in your browser.

## Licence

MIT © 2026 Aravindh Nagarajan. See [LICENSE](./LICENSE). Every block is free under MIT.
