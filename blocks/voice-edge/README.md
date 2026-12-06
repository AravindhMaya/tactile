# Voice Edge

Voice around your composer. Agent state: **Streaming**. Gesture: **Press**.

Three layers you can mix: the **pill** (the mic button breathes, swells with your voice and changes its icon), the **field** (voice bars or living words) and the **room** (light across the whole stage). An optional **edge light** rides on the bar itself.

```tsx
import VoiceEdgeBlock from "./VoiceEdgeBlock";

<VoiceEdgeBlock pill field="bars" room="horizon" />
```

Use the parts on their own: `VoicePill`, `VoiceBars`, `VoiceWords`, `VoiceRoom` and `VoiceEdge` each take a state and a level ref and only draw.

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/voice-edge.json
```

By hand: `npm install lucide-react`, then copy every `.ts` and `.tsx` file in this folder except the tests. Needs Tailwind CSS v4. Add the `--tactile-*` tokens to your global CSS (or pass `fill`).

## What it does

- `VoicePill.tsx`: the mic pill. It breathes when idle, swells with your voice, and its icon follows the state: mic, level bars, dots, speaker.
- `VoiceBars.tsx`, `VoiceWords.tsx`: what fills the reply box. Bars are flat dots when idle, a slow wave while thinking, and tall with your voice. Words light up as they are heard and the newest glows.
- `VoiceRoom.tsx`: light across the stage. **Horizon** rises from the floor, **Room light** glows from the middle, **Room edge** closes in from the sides.
- `VoiceEdge.tsx`: the optional light on the composer's edge. Draws a thin ring and a soft glow outside the bar.
- `useVoiceLevel.ts`: one voice level for every layer, in refs, so nothing re-renders. Pass a real level or it plays a stand-in voice.
- `edge.ts`, `effects.ts`: the motion maths with no DOM. Tested.
- `useAudioLevel.ts`: optional. Reads the microphone into a ref.
- `VoiceEdgeBlock.tsx`, `Composer.tsx`, `Chips.tsx`, `data.ts`, `useTour.ts`, `theme.ts`: the demo used on the site. Copy them only if you want the sample.

None of these touch the microphone, permissions, audio or transcript. You pass state and level.

| State | Pill | Field | Room |
| --- | --- | --- | --- |
| `idle` | Breathes slowly, mic icon. | Flat dots, or "Ask anything". | Nearly dark. |
| `listening` | Swells with your voice, level bars. | Tall bars, or words lighting up. | Follows the voice. |
| `ending` | Shrinks a little. | Falls away. | Pulls in over 1 s (turn cue). |
| `thinking` | Soft tint, breathing, dots. | Slow wave, words dimmed. | Slow breath. |
| `speaking` | Second colour, speaker. | Same, in the second colour. | Second colour. |

Typing never ends voice: the pill and the room keep following your voice, a little softer, and the field shows what you type.

## Sliders

Every effect has sliders as props. 100 is the default look: `edgeSpread`, `edgeStrength`, `edgeReach`, `edgeWeight` (px), `pillSwell`, `pillBreath`, `barsHeight`, `barsWidth` (px), `wordsGlow`, `wordsPace`, `roomReach`, `roomStrength`, and `reactivity`, which scales how strongly every effect follows the voice.

## Props

`pill`, `field` (`none | bars | words`), `room` (`none | horizon | light | edge`), `edgeLight`, `turnCue`, `fill`, `color1`, `color2`, `glow` (edge light), plus the sliders above. A playing preview (`autoplay`) with no layer chosen shows each combination in turn.

- The edge light's glow sits behind your composer and shows only outside it, so the composer needs its own background colour.
- Announces each state in a polite live region. Esc ends voice in the demo.
- Respects reduced motion: one still frame per state, no breathing or bouncing.

## Tested

Motion maths is covered by `edge.test.ts` and `effects.test.ts`. Not yet tested on a real phone, in Safari or Firefox, or with a screen reader.
