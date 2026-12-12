# Loader

Three loaders, **Trails**, **Arc dots** and **Orbit**, and a hook that decides when to show one. Agent state: **Waiting**. Gesture: **Loading**.

Trails is the main one: three or four dots chase each other round one 3D loop, each dragging a fading thread. Depth makes near dots larger and brighter.

Idea from: a three-dot loader that reads as one living thing because its dots differ in size and never move in step, and from assistant-ui's loading state, which leaves the "when" to you. This block answers the "when".

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/loader.json
```

By hand: copy every `.ts`, `.tsx` and `.css` file here (not the test). No extra packages. Needs Tailwind CSS v4 and the Tactile tokens.

## Usage

```tsx
import Loader from "@/components/loader/Loader";
import { useAwaiting } from "@/components/loader/useAwaiting";

function Reply({ isWaiting }: { isWaiting: boolean }) {
  const show = useAwaiting(isWaiting);
  return show ? <Loader form="trails" shape="wavy" dots={4} label="Thinking…" /> : null;
}
```

`useAwaiting(waiting)` returns `true` only when the loader should be on screen:

- A reply that arrives in under **200 ms** never shows one, so nothing flashes.
- Once shown, it stays at least **400 ms**, so it never flickers away.

Both are options: `useAwaiting(waiting, { delay: 300, minShow: 600 })`.

## Props: `Loader`

| Prop | Type | Default |
| --- | --- | --- |
| `form` | `"arc" \| "orbit" \| "trails"` | `"arc"` |
| `size` | `number` (px, 16 to 160; trails draw 1.5 times larger) | `48` |
| `speed` | `number` (seconds per loop on a shared scale, 0.4 to 6) | `1.4` |
| `tone` | `"accent" \| "ink"`: accent tints the lead, ink is text colour only | `"accent"` |
| `lead` | `string` (any CSS colour) | clay for arc and orbit, violet for trails |
| `label` | `string` | none |

Trails only:

| Prop | Type | Default |
| --- | --- | --- |
| `shape` | `"wavy" \| "crown" \| "two"` | `"wavy"` |
| `dots` | `number` (2 to 5) | `4` |
| `tail` | `number` (share of one lap, 10 to 60) | `33` |
| `sizes` | `number[]` (a multiplier per dot, 0.3 to 3) | a gentle ramp |

Unknown values fall back to the default instead of breaking the screen.

## How each one works

- **Trails:** dots sit an equal share of a lap apart on one closed 3D loop and all move at one steady speed, so the trails trace a clear shape instead of a random scribble. Perspective makes near dots larger and brighter and far dots smaller and fainter. The loop is a ring with a gentle ripple (`wavy`), three soft waves (`crown`) or a saddle with two bends (`two`). It is drawn on one canvas, paused off screen.
- **Arc dots:** three dots of different sizes (small to large) on a shallow arch, the small one highest. Each lifts, swells and brightens on an ease-in-out loop, starting a little after the one before, so one is always rising while another settles.
- **Orbit:** three dots tapering in size and opacity circle on an ease-in-out loop, each a beat late. The trail stretches and bunches instead of spinning evenly.

## Accessibility

The loader is a `role="status"` named by its label, or "Loading". Reduced motion shows one still frame (trails included). The dots are decorative and hidden from screen readers.
