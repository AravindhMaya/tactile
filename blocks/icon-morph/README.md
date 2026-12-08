# IconMorph

Icons that morph into each other, within the same stroke count (3 to 6).

```tsx
import IconMorph from "./IconMorph";
import { search } from "./icons/search";

<IconMorph icon={search} size={48} />
```

- `engine.ts`: matching and spring motion, no UI.
- `geometry.ts`: shape helpers on a 24x24 grid.
- `icons/`: one file per icon, so you ship only what you import.
- Respects reduced motion and pauses off screen.
- Style: weight, ends, dashes, faded strokes, three-colour gradient, flow.
- Effects: draw off and on, trails, glow. `svg.ts` also exports a still SVG.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/icon-morph.json
```

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `icon` | required | An icon from `icons/`. |
| `size` | `24` | Pixels. |
| `change` | `"morph"` | `"morph"` or `"draw"`. |
| `label` | – | Accessible name. Leave unset if decorative. |
