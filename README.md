# Tick

**A simple digital time counter.**

Tick is one clean, interactive counter in `HH:MM:SS`. Every digit sits in its own little window and rolls like an odometer when it changes — and in Timer mode you can grab a digit and drag it.

It has three modes in one counter: **Clock**, **Stopwatch** and **Timer**. No accounts, no backend; everything runs in your browser.

## Run it

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

`npm run build && npm start` runs the production build. Deploys to Vercel with no configuration (framework preset: Next.js).

## How to use it

### Clock
Shows your local time, updating every second. The digits that change roll; the rest stay still.

### Stopwatch
- **Start** counts up from `00:00:00`.
- **Pause** freezes it; **Start** again carries on.
- **Reset** goes back to `00:00:00` and stops.

There is no upper limit — after 99 hours the hours simply grow another digit.

### Timer
- Starts at `05:00`. Set a time by **dragging a digit** up (more) or down (less), or tap a preset: **1, 5, 10 or 25 min**.
- Dragging is 1:1 with your finger or pointer. Hold the digit away from where you grabbed it and, after 380 ms, it keeps stepping on its own, faster and faster.
- **Start** counts down. At `00:00:00` it stops, the display flashes three times, and it plays a short beep (800 Hz, 0.4 s).
- **Reset** returns to the last time you set.
- Range: `00:00:00` to `99:59:59`. Changes that would go outside it are ignored.

### Keyboard
| Key | Does |
| --- | --- |
| Click / Tab to the display | Focus it (the focused column is underlined) |
| ArrowLeft / ArrowRight | Move between columns |
| ArrowUp / ArrowDown | Change the focused column by 1 (Timer, when stopped) |
| Space | Start / Pause |
| R | Reset |

### Controls
- **Bounce** (0–100, default 45) — how lively a digit lands. 0 lands dead; 100 overshoots well past.
- **Stagger** (0–120 ms, default 45) — the wait between one column and the next when several roll at once (units first).
- **Sound** (Off by default) — a soft tick on every change.
- **Volume** (0–100%, default 100%) — for the ticks and the timer beep.
- **Light / Dark** and **Stroke off / on** sit top-right.

All changes apply to the live counter immediately.

### Reduced motion
If your system asks for reduced motion, digits change instantly — no roll, no flash, no beep.

## How it's built

- Next.js (App Router), React 19, TypeScript (strict), Tailwind CSS
- [**Motion**](https://motion.dev) (`motion`, imported from `motion/react`) for the digit springs and the flash
- [**Lucide**](https://lucide.dev) (`lucide-react`) for the icons

Those two are the only runtime libraries besides Next.js and React. Sounds are generated with the Web Audio API — there are no audio files.

```
app/
  page.tsx           the whole app: modes, timing, sound, keyboard
  layout.tsx
  globals.css        colour tokens (--tick-bg, --tick-ink, --tick-muted), light + dark
components/
  DigitalCounter.tsx rolling digit windows, drag, arrow keys, blur, flash
  DigitalCounter.css
  Controls.tsx       mode switch, Start/Pause/Reset, presets, sliders
lib/
  time.ts            formatTime, parseTime, clamp and friends — no UI
```

### How the roll works
Each column keeps an ever-growing position instead of a digit. Rolling up adds to it, rolling down subtracts, and the digit shown is the position modulo the column's base (10, or 6 for tens of minutes and seconds). That is why `9 → 0` still rolls upward, and why a carry like `00:00:59 → 00:01:00` rolls three columns in the same direction. A Motion spring animates the position; the column's speed drives a vertical-only SVG blur, so fast spins smear slightly.

## Licence

MIT © 2026 Aravindh Nagarajan. See [LICENSE](./LICENSE).
