# Time Killer

A chat reply box that grows into a one-key game while the agent works. Agent state: **Thinking**.

![Time Killer: Runner and Glider inside a reply box](preview.gif)

- **Runner** (default): Space jumps; hold longer to jump higher. Stay down to pass under floating obstacles.
- **Glider**: hold Space to fly, collect coins, avoid zappers and ghosts.
- Pacing follows the originals: a clear opening, one obstacle at a time, floating ones and ghosts after score 450. Speed keeps rising.
- Opens only when the box is empty and `thinking` is true. Typing closes it and keeps your text.
- Tap works on touch screens. Best scores are saved in `localStorage`. Respects reduced motion.
- Sound is off by default: use the speaker button or the `sound` prop. ✕ closes the game until the next reply.

```tsx
<TimeKiller thinking={isThinking} value={draft} onChange={setDraft} onSubmit={send} onStop={stop} />
```

Rules live in `game.ts` (tests: `npm test`). Drawing is in `Scenes.tsx` and `Sprites.tsx`.

Inspiration: the Chrome offline dino game and Jetpack Joyride. MIT.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/time-killer.json
```

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `thinking` | demo | `true` while your agent works. |
| `value, onChange` | own state | The reply text. |
| `onSubmit, onStop` | – | Send and stop. |
| `delay` | `3` | Seconds before the game opens. |
| `sound` | `false` | Beeps. |
| `keyboard` | `"self"` | Where Space works: `"page"`, `"self"`, `"off"`. |
| `model, effort, note` | placeholders | Toolbar text. Pass your own. |
| `fill` | `"light"` | `"light"` or `"dark"`. |
