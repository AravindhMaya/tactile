# Talk Aloud

A reply you can hear: the words being said are marked as the voice reaches them. Agent state: **Streaming** (speaking). Gesture: **Press**.

![Talk Aloud: a speaker grows into a small player while an amber pill follows each word, then a voice turn where the reply appears as it is spoken and is cut off when you talk over it](preview.gif)

Idea from: the read-aloud button under replies in ChatGPT and Claude, and the live captions in voice modes, joined into one thing that never lets the text run ahead of the voice and shows what was left unsaid when you cut in.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/talk-aloud.json
```

By hand: `npm install lucide-react`, then copy `TalkAloud.tsx`, `Words.tsx`, `Players.tsx`, `LiveStatus.tsx`, `useSpeech.ts`, `logic.ts`, `theme.ts` and `types.ts`. The other files are the demo: `TalkAloudBlock.tsx`, `useTalkLevel.ts`, `samples.ts`, plus copies of Voice Edge's reply box and light. Needs Tailwind CSS v4.

## Usage

Read aloud, under a written reply:

```tsx
import TalkAloud from "@/components/talk-aloud/TalkAloud";

<TalkAloud text={reply} actions={<CopyButton />} />
```

A voice reply. The words appear as they are said, and `interrupt()` stops it when the person starts talking:

```tsx
const talk = useRef<TalkAloudHandle>(null);

<TalkAloud ref={talk} text={reply} mode="live" thinking={!reply} onStateChange={setVoice} />
// your microphone hears speech: talk.current?.interrupt()
```

With [Voice Edge](../voice-edge), give the light the reply's colour and pulse it on each word:

```tsx
<VoiceEdge state={voice === "speaking" ? "speaking" : "listening"} level={level} color2={voiceColor("amber", fill)}>
  <Field … />
</VoiceEdge>
```

## Props

| Prop | Default | |
| --- | --- | --- |
| `text` | | The reply. |
| `mode` | `"read"` | `read`: a speaker button reads the written reply. `live`: words appear as they are said. |
| `highlight` | `"glide"` | `glide`, `spotlight`, `marker`, `aurora` or `tracer`. |
| `tone` | `"amber"` | `mono`, `blue`, `mint` or `amber`. |
| `player` | `"pill"` | Read mode: `pill` grows out of the speaker; `ring` makes the speaker a progress ring (tap to pause, hold for speed). |
| `sound` | `true` | Off: the words still move, at the estimated pace. |
| `thinking` | `false` | Live mode: show Thinking until `text` arrives. |
| `autoPlay` | `true` | Live mode: speak as soon as `text` arrives. |
| `actions` | | Read mode: buttons before the speaker, like Copy. |
| `lang` | `"en-US"` | Voice language. |
| `onStateChange` | | `idle`, `thinking`, `speaking`, `paused`, `cut` or `done`. |
| `onWord` | | Each word as it is said, for a voice light. |
| `ref` | | `play(from?)`, `pause()`, `resume()`, `interrupt()`, `stop()`. |
| `fill` | Tactile tokens | `light` or `dark`. |

## Rules built in

- **The text never runs ahead of the voice** in a live reply. You can tap a word already said to hear it again, never one still to come.
- **Cutting in keeps what was left.** A caret marks the spot, and the rest folds into "34 words not said" with Show and Continue.
- **Words follow the browser's own voice.** Most voices report each word as they say it. Where a voice doesn't, or goes quiet mid-reply, or sound is off, words are timed by estimate.
- **Sound needs a tap.** Browsers block speech until the page has been touched. A live reply that starts by itself keeps moving silently and shows **Tap for sound**.
- **Colour only marks the live moment.** Said words settle back to plain ink, and a coloured word is mixed toward the ink so it stays readable on white.
- **Keyboard:** Space pauses and resumes, Left and Right move by sentence, Esc talks over a live reply. Reduced motion: the highlight jumps instead of gliding or sweeping, and new words don't fade in.
