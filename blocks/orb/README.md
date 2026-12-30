# Orb

![Orb in its four themes: glow, plain, gradient and clay, each listening, thinking and speaking](preview.gif)

The face of a voice assistant. Four themes, each showing when it listens, thinks and speaks. Agent state: **Streaming**. Gesture: **Press**.

Each state has its own motion, so you can read it without words: your voice goes **in** while it listens, it **turns over** while it thinks, and the reply comes back **out** while it speaks.

Idea from: the assistant orbs in today's voice products, stock sets of dotted spheres and glass bubbles, risograph gradients and modelling clay. The drawing code here is original.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/orb.json
```

By hand: copy every `.ts` and `.tsx` file here (not the test). `Orb` needs no packages. The demo, `OrbBlock.tsx`, uses `lucide-react`, Tailwind CSS v4 and the Tactile tokens; delete it if you only want the orb.

## Usage

```tsx
import Orb from "@/components/orb/Orb";
import { useAudioLevel } from "@/components/orb/useAudioLevel";

const mic = useAudioLevel(); // mic.start() from a click
const voice = useAudioLevel(); // voice.start(stream) with the assistant's audio

<Orb theme="glow" look="mesh" state={state} level={state === "speaking" ? voice.level : mic.level} />;
```

`level` can be a number or a ref. A ref is read every frame, so nothing re-renders while someone talks. Without a level, a stand-in voice plays.

## Which theme?

| Theme | What it is | Good for |
| --- | --- | --- |
| `glow` | Light on a dark surface, in five looks | Dark apps and full-screen voice |
| `plain` | A solid ball in close tones, in three patterns | Everyday apps on white, and small sizes |
| `gradient` | Two to four colours folded together | Creative and consumer products |
| `clay` | A matte lump you could hold | Friendly companions and hardware |

- **Looks of Glow** (`look`): `mesh` is the all-rounder, `threads` works in a single colour, `silk` leaves its middle free for a timer or icon, `curtain` shows most plainly that you are heard, `swarm` makes thinking easy to spot.
- **Patterns of Plain** (`pattern`): `drift` is like dye in water, `fold` is soft creases, `tide` is a level that rises with the voice.

## Which size?

A small orb is redrawn, not shrunk: fewer and larger dots, thicker lines, calmer folds, and it fills its square. `size` is the whole square.

| Where | Size | Works best |
| --- | --- | --- |
| Beside a line of text | 24 to 32 px | `plain`, `gradient`, `curtain` |
| Avatar or chat header | 40 to 56 px | any theme. Avoid `swarm` below 64 px. |
| Card or bottom sheet | 96 to 160 px | any |
| Full-screen voice | 240 px and up | any |

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `theme` | `"glow" \| "plain" \| "gradient" \| "clay"` | `"glow"` |
| `look` | `"mesh" \| "threads" \| "silk" \| "curtain" \| "swarm"`, in Glow | `"mesh"` |
| `pattern` | `"drift" \| "fold" \| "tide"`, in Plain | `"drift"` |
| `state` | `"idle" \| "listening" \| "thinking" \| "speaking"` | `"idle"` |
| `level` | `number \| { current: number }`, 0 to 1 | a stand-in voice |
| `size` | `number` (px, 16 to 640; shrinks to fit) | `260` |
| `colors` | up to four hex colours | the theme's own |
| `dark` | `boolean`: is the surface behind it dark? | read from the text colour |
| `label` | `string`: what a screen reader hears | `"Assistant listening"`, and so on |

Every number that shapes a look is a prop too. 1 is the designed amount for most. All of them, with their ranges, are in `settings.ts`:

- **Mesh, Threads:** `depth`, `detail`, `twist`, `density`, `flow`. Mesh also takes `dotSize`.
- **Silk:** `ribbons`, `foldIn`, `waves`, `sheen`, `line`.
- **Curtain:** `height`, `layers`, `tightness`, `glass`, `line`.
- **Swarm:** `particles`, `scatter`, `dotSize`, `burst`, `rings`, `tilt`, `ringWidth`, `flow`.
- **Every look of Glow:** `glow`.
- **Plain, Gradient:** `softness`, `swirl`. Gradient also takes `colorCount` (2 to 4) and `grain`.
- **Clay:** `press`, `lumps`, `stripes`, `shadow`.
- **All:** `speed`, `reactivity`, `seed`, `saturation`, `warmth`, `contrast`.

Changing `theme`, `look` or `pattern` fades from one to the other.

Unknown themes, looks, states, colours and out-of-range numbers fall back instead of breaking the screen.

## How it works

- `motion.ts`: state and voice level in, smooth numbers out. No DOM, tested.
- `settings.ts`: the themes, the ranges and the colour grading. No DOM, tested.
- `fit.ts`: what changes when the orb is small. No DOM, tested.
- `shapes.ts`, `shaders.ts`, `solids.ts`: the points Glow is built from, how the graphics card moves and paints them, and the three solid themes. A shader value has the same name as its setting.
- `renderer.ts`, `bloom.ts`, `gl.ts`: draw one frame, then the glow on small fixed images, so its cost doesn't grow with the orb.
- `runOrb.ts`: the loop. It rests off screen, steps its sharpness down on a slow device before it drops the glow, and comes back if the browser takes the graphics card away.

Each orb uses one WebGL context, and browsers allow about 16 on a page. For a long list of avatars, use one live orb and still pictures.

## Accessibility

The orb is an image named by its state. Announce state changes in your own words with a live region. Reduced motion shows one still picture for each state. Where WebGL is off, a plain ball in the same colours changes size with the state.

`useAudioLevel` only measures loudness: nothing is recorded or sent, and the microphone is released on `stop()` and when the component goes away.
