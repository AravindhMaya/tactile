# Tactile

**Interactive components for AI products.**

Tactile is a catalog of small, hands-on React components ("blocks"). There are three places to meet one:

- **The wall** (`/`): every block, live and playable, in an uneven-height grid. Search by name, filter by the agent state a block covers (Thinking, Streaming, Tool use, Approval, Waiting, Handoff, Review). Each tile has copy-install and open buttons.
- **The block page** (`/blocks/<slug>`), with three tabs:
  - **Preview**: a large live stage and a control panel with Feel presets. Every control updates the block instantly *and* the URL (`/blocks/tick?bounce=45&stagger=45…`), so a tuned block can be shared or reloaded.
  - **In context**: the block inside real AI-product moments (a chat, a dialog, a phone), each with a Copy recipe button.
  - **Code**: install, usage, every source file and how it works, each with a Copy button.
- **Changelog** (`/changelog`): a new block every day. **Saved** (`/saved`): blocks you saved with their settings, kept in your browser.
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
npx shadcn@latest add https://tactile-beta.vercel.app/r/tick.json
```

This installs `motion` and `lucide-react`, writes five files to `components/tick/`, and adds the `--tactile-*` tokens and Tailwind colour names to your global CSS.

**By hand**

1. `npm install motion lucide-react`
2. Open `/blocks/tick`, switch to **Code**, and copy each file into `components/tick/` (`Tick.tsx`, `FlipDisplay.tsx`, `ArcTurner.tsx`, `turner.ts`, `useAudio.ts`, `useClocks.ts`, `time.ts`, `tick.css`).
3. Add the tokens to your global CSS. **Copy prompt** on the block page gives you all of it in one go: licence, file paths, install command, every file and the CSS. You can paste it into an AI coding assistant.
4. Use it:

```tsx
import Tick from "@/components/tick/Tick";

export default function Page() {
  return <Tick fill="light" bounce={45} stagger={45} />;
}
```

To match your design system, point the tokens at your own variables, e.g. `--tactile-ink: var(--foreground)`. Dark mode follows `data-theme="dark"` on any ancestor.

## Working on the code

```bash
npm run typecheck && npm run lint && npm test   # rules and maths
npm run check:install                           # every block installs and typechecks on its own
npm run test:e2e                                # clicks and keys in a real browser
```

First time for the browser tests: `npx playwright install chromium`.

## Add a block

1. **Copy Tick's folder pattern.** Create `blocks/<slug>/` with the component (`<Name>.tsx`, default export, `"use client"`) and a `README.md` (props, usage, install). Read colours from the `--tactile-*` tokens.
2. **Add one registry entry** to `lib/registry.json`: `name`, `slug`, `agentState`, `gesture`, `added` (date), `tile.height` (each block picks its own tile height, so the wall stays uneven), `description`, `longDescription`, `howItWorks`, `presets`, `contexts` (In context scenes: `chat`, `dialog` or `phone`, with the props to use), `keyboard`, `reducedMotion`, `free`, `license`, `author`, `dependencies`, `component`, `inApp` (the block wired to real data), the `files` to ship (`source` in this repo, `target` in the user's app), and `props` with defaults. Give a prop a `control` (`{ "kind": "switch", "options": […] }` or `{ "kind": "level", "min", "max", "unit" }`) and it appears on the block page and in the URL automatically.
3. **Register the live component** with one line in `blocks/index.ts`: `<slug>: <Name>,`.
4. **Add a changelog entry** to `lib/changelog.json`.

That's it: the wall card, the block page, the props table, the code view, Copy prompt and `public/r/<slug>.json` all come from those.

## Project layout

```
app/
  page.tsx               the wall
  blocks/[slug]/page.tsx block page (one static page per registry entry)
  changelog/page.tsx     a new block every day (from lib/changelog.json)
  saved/page.tsx         blocks saved in this browser, with their settings
  docs/page.tsx          install guide
  layout.tsx, globals.css  --tactile-* tokens, light + dark
blocks/
  index.ts               slug -> live component
  tick/Tick.tsx          the Tick block (the old standalone page, now a component)
  tick/README.md
components/
  Controls.tsx                             Segmented control used by the site
  BlockCard.tsx, BlockView.tsx, CodeView.tsx, ContextScenes.tsx, ControlsPanel.tsx, CopyButton.tsx, SavedList.tsx, SiteHeader.tsx, Wall.tsx
lib/
  registry.json          the source of truth for every block
  changelog.json         one entry per new block
  blocks.ts              typed registry + URL <-> props helpers
  prompt.ts              builds the Copy prompt text
  time.ts                Tick's time helpers
scripts/build-registry.mjs   writes public/r/registry.json and public/r/<slug>.json
```

## Design system

Everything uses Tactile's own tokens (`--tactile-*`, light and dark via `data-theme`), the system UI font, pill-shaped controls and grey stage tiles with a white card inside. The site is **dark by default**, with a light/dark switch in the header that is remembered in the browser. Block previews follow the site mode unless you set a block's Fill yourself. shadcn is only the install route; none of its default styling is used.

Not in v1: accounts, payments, a database, an MCP server. Saved blocks live only in your browser.

## Licence

MIT © 2026 Aravindh Nagarajan. See [LICENSE](./LICENSE). Every block is free under MIT.
