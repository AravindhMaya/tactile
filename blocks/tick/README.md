# Tick

A split-flap clock, stopwatch and timer. Agent state: **Waiting**. Gesture: **Drag**.

Idea from: split-flap departure boards and the dial of a kitchen timer.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/tick.json
```

By hand: `npm install motion lucide-react`, copy the files in this folder (not the test) into e.g. `components/tick/`, and add the `--tactile-*` tokens to your global CSS (**Copy prompt** on `/blocks/tick` gives them).

## Usage

```tsx
import Tick from "@/components/tick/Tick";

export default function Page() {
  return <Tick color="midnight" defaultMinutes={25} />;
}
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `color` | `"oxblood" \| "teal" \| "aubergine" \| "olive" \| "midnight" \| "clay" \| "classic"` | `"classic"` | Colour pairing. Classic is black and white and follows fill. |
| `fill` | `"light" \| "dark"` | `"light"` | Light or dark card, for the Classic colour. |
| `stroke` | `boolean` | `false` | Thin border around the card. |
| `sound` | `boolean` | `false` | Soft click on every change. |
| `bounce` | `number` | `45` | How far a flap rebounds when it lands, 0–100. |
| `stagger` | `number` | `45` | Wait between one flipping column and the next, in ms. Units roll first. |
| `volume` | `number` | `100` | Volume for ticks and the timer beep, 0–100. |
| `defaultMode` | `"clock" \| "stopwatch" \| "timer"` | `"timer"` | Mode shown first. |
| `showModes` | `boolean` | `true` | Show the Clock / Stopwatch / Timer tabs. |
| `defaultMinutes` | `number` | `5` | Minutes set at the start, 0–99. |
| `autoStart` | `boolean` | `false` | Start the stopwatch or timer as soon as it appears. |
| `compact` | `boolean` | `false` | Smaller digits, for cards and tight spaces. |
| `keyboard` | `"page" \| "self" \| "off"` | `"page"` | Where Space (Start/Pause) and R (Reset) work: anywhere, only while Tick has focus, or nowhere. |
| `showHint` | `boolean` | `false` | Rock the dial gently until it is first turned. |
| `className` | `string` | `""` | Extra classes on the wrapper. |

## Behaviour

- Clock shows local time; Stopwatch counts up.
- Timer: drag or flick the dial to set 0–99 minutes. Turning it stops the countdown.
- At 00:00 it stops and beeps. Start runs the same time again.
- Keyboard: on the dial, arrows turn 1 minute and Page Up / Page Down 5. Space starts and pauses, R resets.
- Reduced motion: numbers change instantly, with no flip, glide or beep.

Free under MIT © 2026 Aravindh Nagarajan.
