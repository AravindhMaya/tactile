# Voice Edge

A light on your reply box that shows what voice is doing. Agent state: **Streaming**. Gesture: **Press**.

Idea from: the animated borders and edge glows in current phone assistants, with a quieter job. The box never changes shape; only its edge does.

```tsx
import VoiceEdge from "./VoiceEdge";

<VoiceEdge state="listening" level={micLevel} typing={isTyping}>
  <YourComposer />
</VoiceEdge>
```

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/voice-edge.json
```

By hand: `npm install lucide-react`, then copy every `.ts` and `.tsx` file in this folder except the tests. Needs Tailwind CSS v4. Add the `--tactile-*` tokens to your global CSS (or pass `fill`).

## What it does

- `VoiceEdge.tsx`: wraps your composer. It draws a thin ring and a soft glow on the edge and nothing else. It never touches the microphone, permissions, audio or transcript.
- `edge.ts`: the motion maths with no DOM. Tested.
- `useAudioLevel.ts`: optional. Reads the microphone into a ref, so the edge follows your real voice without re-rendering.
- `VoiceEdgeBlock.tsx`, `Composer.tsx`, `data.ts`, `useTour.ts`, `theme.ts`: the demo chat used on the site. Copy them only if you want the sample.

| State | The edge |
| --- | --- |
| `idle` | A faint, still edge. |
| `listening` | Light spreads from the centre with your voice. With `typing`, the same spread, a little softer. |
| `ending` | The spread pulls in toward the centre once (1 s), so the end of your turn is visible. Turn it off with `turnCue={false}`. |
| `thinking` | A slow, low-contrast flow along the edge. |
| `speaking` | The same spread in the second colour. |

Typing never ends voice. Set `typing` while voice is on and the light keeps following the voice.

## Effects

Pick one with `effect`. It plays on its own and every other effect is completely off. On the site they live in the **Effects** tab.

| `effect` | What it draws |
| --- | --- |
| `edge` (default) | The light on the edge of the reply box. |
| `pill` | The voice button becomes a breathing pill while voice is on. It swells with your voice and its icon follows the state (bars, dots, speaker). |
| `bars` | Voice bars in the reply box: flat dots when idle, a slow wave while thinking, tall bars with your voice. |
| `words` | Words light up as they are heard, and the newest one glows. |
| `room` | Light behind the whole chat. Set `room` to `horizon` (rises from the bottom), `light` (a glow from the middle) or `edge` (closes in from the sides). |

Every effect has sliders as props, where 100 is the default look: `edgeSpread`, `edgeStrength`, `edgeReach`, `edgeWeight` (px), `pillSwell`, `pillBreath`, `barsHeight`, `barsWidth` (px), `barsGap` (px), `barsCount`, `barsSpeed`, `barsSmooth`, and `barsMotion` (`spread` from the middle, or `wave`), `wordsGlow`, `wordsPace`, `roomReach`, `roomStrength`, and `reactivity` for how strongly every effect follows the voice. The extra layers are `VoicePill.tsx`, `VoiceBars.tsx`, `VoiceWords.tsx`, `VoiceRoom.tsx`, `effects.ts` and `useVoiceLevel.ts`.

## Props

`state`, `level` (a number, or a ref you update every frame; omit it for a stand-in voice), `typing`, `turnCue`, `radius` (match your composer's corners), `fill`, `palette` (`blue`, `dusk`, `mint`, `graphite`, `custom`), `colorMode` (`gradient` or `mono`), `color1`, `color2` (for `custom`), `glow`.

- The glow sits behind your composer and shows only outside it, so the composer needs its own background colour. The light eases in and out; there is no pointed peak.
- Announces each state in a polite live region. Esc ends voice in the demo.
- Respects reduced motion: one still frame per state, no pull-in or flow.
- Pauses off screen.

## Tested

Motion maths is covered by `edge.test.ts`. Not yet tested on a real phone, in Safari or Firefox, or with a screen reader.
