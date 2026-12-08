# Tick

A split-flap time counter. Agent state: **Waiting**. Gesture: **Drag**.

Idea from: split-flap departure boards and flip clocks, made hands-on by letting you drag the digits.

Timer, stopwatch and clock in one `HH:MM:SS` split-flap board. Numbers flip when they change, carries ripple across columns with a stagger, a row of colour flaps turns off as time runs out, and in Timer mode you can drag a digit up or down to set the time.

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/tick.json
```

By hand: `npm install motion lucide-react`, then copy `Tick.tsx`, `DigitalCounter.tsx`, `DigitalCounter.css`, `Controls.tsx` and `time.ts` into one folder (e.g. `components/tick/`). Add the `--tactile-*` tokens to your global CSS; **Copy prompt** on `/blocks/tick` gives you the exact CSS.

## Usage

```tsx
import Tick from "@/components/tick/Tick";

export default function Page() {
  return <Tick fill="dark" stroke bounce={45} stagger={45} defaultMode="timer" />;
}
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `fill` | `"light" \| "dark"` | `"light"` | Colour scheme of the card. |
| `stroke` | `boolean` | `false` | Thin border around the card. |
| `sound` | `boolean` | `false` | Soft tick on every change. |
| `bounce` | `number` | `45` | How lively a digit lands, 0–100. 0 lands dead, 100 overshoots well past. |
| `stagger` | `number` | `45` | Wait between one rolling column and the next, 0–120 ms. Units roll first. |
| `volume` | `number` | `100` | Volume for ticks and the timer beep, 0–100. |
| `defaultMode` | `"clock" \| "stopwatch" \| "timer"` | `"timer"` | Mode shown first. |
| `compact` | `boolean` | `false` | Smaller digits, for cards and tight spaces. |
| `showModes` | `boolean` | `true` | Show the Clock / Stopwatch / Timer tabs. |
| `keyboard` | `"page" \| "self" \| "off"` | `"page"` | Where Space (Start/Pause) and R (Reset) work. |
| `showHint` | `boolean` | `false` | Show the drag hint under the card. |
| `className` | `string` | `""` | Extra classes on the wrapper. |

## Behaviour

- **Clock**: live local time, every second.
- **Stopwatch**: Start / Pause / Reset; no upper limit.
- **Timer**: defaults to 05:00; set it by dragging a digit (1:1, holding for 380 ms makes it repeat faster and faster) or with the 1 / 5 / 10 / 25 min presets. At 00:00:00 it stops, flashes three times and beeps (800 Hz, 0.4 s). Reset returns to the last set time. Max 99:59:59.
- **Keyboard**: click or Tab to the display; ArrowLeft / ArrowRight pick a column, ArrowUp / ArrowDown change it, Space starts/pauses, R resets.
- **Reduced motion**: digits change instantly, with no flip, flash or beep.

Free under MIT © 2026 Aravindh Nagarajan.
