# Voice Edge

How a chat composer behaves while voice mode is on. Agent state: **Listening**. Gesture: **Speak**.

Idea from: the glow-and-orb treatments in today's voice assistants, moved off the orb and onto the composer you already have, so listening, typing, thinking and speaking all read in one place.

<!-- Add preview.gif here (record the autoplay loop) -->

Four layers you can mix: an **edge ring** (light along the composer's own border; wrap the composer in `VoiceRing`), a **pill** (the mic button breathes, swells with the voice, and swaps its icon), a **field** (voice bars or live words) and a **room** (horizon, light or edge, painted behind the stage). Typing while voice is on does not stop it.

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/voice-edge.json
```

By hand: `npm install motion lucide-react`, then copy every `.ts` and `.tsx` file in this folder except the tests. Needs Tailwind CSS v4. Add the `--tactile-*` tokens to your global CSS (or pass `fill`).

## Add it to your chat

You keep the mic, permissions, model and transcript. VoiceEdge only draws.

```tsx
import VoiceEdge from "@/components/voice-edge/VoiceEdge";
import VoicePill from "@/components/voice-edge/VoicePill";
import VoiceField from "@/components/voice-edge/VoiceField";
import { useAudioLevel } from "@/components/voice-edge/useAudioLevel";

const level = useAudioLevel(micStream, state === "listening" || state === "typing");

<VoiceEdge state={state} level={level} field="bars" room="horizon">
  <Chat />
  <Composer>
    <VoicePill onClick={endVoice} />
    <VoiceField transcript={heard} typed={draft} reply={answer} replyProgress={spoken}>
      <input /> {/* shown when field="none" */}
    </VoiceField>
  </Composer>
</VoiceEdge>
```

## Props (VoiceEdge)

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `state` | `"idle" \| "listening" \| "typing" \| "ending" \| "thinking" \| "speaking"` | required | Where the conversation is. |
| `level` | `number` (0 to 1) | `0` | The reader's voice while listening, the assistant's while speaking. |
| `field` | `"none" \| "bars" \| "words"` | `"bars"` | What fills the composer. |
| `room` | `"none" \| "horizon" \| "light" \| "edge"` | `"horizon"` | Light behind the stage. |
| `turnCue` | `boolean` | `false` | A short pull-in in the `ending` state, before the reply. |
| `fill` | `"light" \| "dark"` | follows host | Colour scheme. Override the accents with `--ve-ac` and `--ve-ac2`. |

## Accessibility

State changes are announced in a polite live region. The pill is a real button when you pass `onClick`. With reduced motion there is no breathing, bouncing or easing; the level still shows as a fixed size and brightness.

## Limits

CSS only (no shader). The room needs `@property` for smooth easing; without it, the glow steps between levels. `ending` is only drawn if you send that state.
