# Time Killer

A chat reply box that grows into a one-key game while the agent works. Agent state: **Thinking**.

![Time Killer: Runner and Ink Glide inside a reply box](preview.gif)

- **Runner** (default): Space jumps. Stay down to pass under floating obstacles.
- **Ink Glide**: hold Space to fly, collect coins, avoid bars and ghosts.
- Pacing follows the originals: a clear opening, one obstacle at a time, floating ones and ghosts after 20s.
- Opens only when the box is empty and `thinking` is true. Typing closes it and keeps your text.
- Tap works on touch screens. Best scores are saved in `localStorage`. Respects reduced motion.

```tsx
<TimeKiller thinking={isThinking} value={draft} onChange={setDraft} onSubmit={send} onStop={stop} />
```

Rules live in `game.ts` (tests: `npm test`). Drawing is in `Scenes.tsx` and `Sprites.tsx`.

Inspiration: the Chrome offline dino game and Jetpack Joyride. MIT.
