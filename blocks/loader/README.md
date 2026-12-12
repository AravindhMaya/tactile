# Loader

Three or four dots in 3D, each dragging or hanging on a fading thread, in three forms: **Chase** round one loop, **Tumble** with the loop turning a quarter at a time, and **Tether** swinging from a still centre. A hook decides when to show it. Agent state: **Waiting**. Gesture: **Loading**.

Depth does the work: near dots are larger and brighter, far dots smaller and fainter. The first dot carries one cool tint, so the loader works on light and dark with only your text colour.

Idea from: a three-dot loader that reads as one living thing because its dots differ and never move in step, and from assistant-ui's loading state, which leaves the "when" to you. This block answers the "when".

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
  return show ? <Loader form="tumble" dots={4} label="Thinking…" /> : null;
}
```

`useAwaiting(waiting)` returns `true` only when the loader should be on screen:

- A reply that arrives in under **200 ms** never shows one, so nothing flashes.
- Once shown, it stays at least **400 ms**, so it never flickers away.

Both are options: `useAwaiting(waiting, { delay: 300, minShow: 600 })`.

## Props: `Loader`

| Prop | Type | Default |
| --- | --- | --- |
| `form` | `"chase" \| "tumble" \| "tether"` | `"chase"` |
| `shape` | `"wavy" \| "crown" \| "two"`: the loop, for chase and tumble | `"wavy"` |
| `swing` | `"sweep" \| "tripod" \| "free"`: how tether dots swing | `"sweep"` |
| `pulse` | `boolean`: a swell runs along each thread (chase and tumble) | `true` |
| `dots` | `number` (2 to 5) | `4` |
| `size` | `number` (px, 16 to 160; the canvas is 1.5 times larger) | `80` |
| `speed` | `number` (seconds per loop, 0.4 to 6) | `1.4` |
| `tail` | `number` (share of one lap, 10 to 60; chase and tumble) | `33` |
| `tone` | `"accent" \| "ink"`: accent tints the lead dot, ink is text colour only | `"accent"` |
| `lead` | `string` (any CSS colour) | `#7b86ff` |
| `sizes` | `number[]` (a multiplier per dot, 0.3 to 3) | a gentle ramp |
| `label` | `string` | none |

Unknown values fall back to the default instead of breaking the screen.

## How it works

Dots sit an equal share of a lap apart on one closed 3D loop and all move at one steady speed, so the trails trace a clear shape instead of a random scribble. Perspective makes near dots larger and brighter and far dots smaller and fainter. The loop is a ring with a gentle ripple (`wavy`), three soft waves (`crown`) or a saddle with two bends (`two`). It is drawn on one canvas, and pauses when off screen.

**Tumble** turns the whole loop a quarter turn at a time, alternating axis Y, X, Y, X, Y, X (six turns return to where they began). Each turn is a slightly under-damped spring: it glides, overshoots a little, and settles. Every thread remembers the turns, so it bends as the loop moves, and a bright swell runs along it, faster while the loop is turning.

**Tether** hangs each dot on a thin thread from a hollow centre that never moves. `sweep` puts every dot on one pattern a beat apart, `tripod` keeps them evenly spread while the whole cage swings and turns, and `free` lets each wander. `sweep` and `tripod` repeat exactly every lap, so the loop never jumps.

## Accessibility

The loader is a `role="status"` named by its label, or "Loading". Reduced motion shows one still frame. The dots are decorative and hidden from screen readers.
