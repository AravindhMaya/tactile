# Status reel

One pill that says what an agent is doing, in ten states, and a reel to turn through them. Agent state: **Thinking**. Gesture: **Drag**.

Idea from: the "Needs your input" label in Claude, split into every state an agent can be in, and turned with the dial from Tick.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/status-reel.json
```

By hand: copy every `.ts`, `.tsx` and `.css` file here (not the test). No extra packages. Needs Tailwind CSS v4 and the Tactile tokens.

## Usage

```tsx
import StatusLabel from "@/components/status-reel/StatusLabel";

<StatusLabel state="working" label="Reading files" onStop={stop} />

// In a chat, as the agent's own line:
<StatusLabel state="thinking" variant="plain" />
```

## Props: `StatusLabel`

| Prop | Type | Default |
| --- | --- | --- |
| `state` | `"queued" \| "thinking" \| "working" \| "responding" \| "needs-input" \| "completed" \| "failed" \| "retrying" \| "paused" \| "stopped"` | required |
| `radius` | `number` (px) | `999`, a full pill |
| `variant` | `"pill" \| "plain"` | `"pill"` |
| `label` | `string` | the state's name |
| `shimmer` | `boolean` | `true` |
| `timerAfter` | `number \| false` (seconds) | `10` |
| `settle` | `boolean` | `true` |
| `onStop` | `() => void` | – |
| `announce` | `boolean` | `true` |

`StatusReel` takes `defaultState`, `onChange`, `shimmer` and `sound`.

## Accessibility

Each state has its own shape, so it reads without colour. The dial is a slider: arrows turn one state, Home and End jump. Hold to stop works with Space or Enter; screen readers press twice. Reduced motion stops the animation, shimmer and gliding.
