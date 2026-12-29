# Orb

![Orb through its five looks: mesh, threads, silk, curtain and swarm, each listening, thinking and speaking](preview.gif)

The face of a voice assistant. Five looks, each showing when it listens, thinks and speaks. Agent state: **Streaming**. Gesture: **Press**.

Each state has its own motion, so you can read it without words: your voice travels **in** while it listens, the shape **twists or orbits** while it thinks, and the reply travels **out** while it speaks.

Idea from: the assistant orbs in today's voice products, and stock sets of dotted spheres, glass bubbles and wave spheres. The drawing code here is original.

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

<Orb look="mesh" state={state} level={state === "speaking" ? voice.level : mic.level} />;
```

`level` can be a number or a ref. A ref is read every frame, so nothing re-renders while someone talks. Without a level, a stand-in voice plays.

## Which look?

| Look | What it is | Good for |
| --- | --- | --- |
| `mesh` | A sphere of fine dots that folds | Full-screen voice mode. The all-rounder. |
| `threads` | The same sphere in thin lines | Developer and pro tools, or a single colour |
| `silk` | Ribbons inside a clear bubble | Calm products. The empty middle can hold a timer or an icon. |
| `curtain` | A wave of light in glass | Calls, dictation and notes, where people need to see they are heard |
| `swarm` | Particles that change formation | Agents that work for a while: thinking is easy to spot |

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `look` | `"mesh" \| "threads" \| "silk" \| "curtain" \| "swarm"` | `"mesh"` |
| `state` | `"idle" \| "listening" \| "thinking" \| "speaking"` | `"idle"` |
| `level` | `number \| { current: number }`, 0 to 1 | a stand-in voice |
| `size` | `number` (px, 16 to 640; shrinks to fit) | `260` |
| `colors` | three hex colours | violet, blue, pink |
| `dark` | `boolean`: is the surface behind it dark? | read from the text colour |
| `label` | `string`: what a screen reader hears | `"Assistant listening"`, and so on |

Every number that shapes a look is a prop too. 1 is the designed amount for most. All of them, with their ranges, are in `settings.ts`:

- **Mesh, Threads:** `depth`, `detail`, `twist`, `density`, `flow`. Mesh also takes `dotSize`.
- **Silk:** `ribbons`, `foldIn`, `waves`, `sheen`, `line`.
- **Curtain:** `height`, `layers`, `tightness`, `glass`, `line`.
- **Swarm:** `particles`, `scatter`, `dotSize`, `burst`, `rings`, `tilt`, `ringWidth`, `flow`.
- **All:** `glow`, `speed`, `reactivity`, `seed`, `saturation`, `warmth`, `contrast`.

Unknown looks, states, colours and out-of-range numbers fall back instead of breaking the screen.

## How it works

- `motion.ts`: state and voice level in, smooth numbers out. No DOM, tested.
- `settings.ts`: the looks, the ranges and the colour grading. No DOM, tested.
- `shapes.ts`, `shaders.ts`: the points of each look, and how the graphics card moves and paints them. A shader value has the same name as its setting.
- `renderer.ts`, `bloom.ts`, `gl.ts`: draw one frame, then the glow on small fixed images, so its cost doesn't grow with the orb.
- `runOrb.ts`: the loop. It rests off screen, steps its sharpness down on a slow device before it drops the glow, and comes back if the browser takes the graphics card away.

Each orb uses one WebGL context, and browsers allow about 16 on a page. For a long list of avatars, use one live orb and still pictures.

## Accessibility

The orb is an image named by its state. Announce state changes in your own words with a live region. Reduced motion shows one still picture for each state. Where WebGL is off, a plain ball in the same colours changes size with the state.

`useAudioLevel` only measures loudness: nothing is recorded or sent, and the microphone is released on `stop()` and when the component goes away.
