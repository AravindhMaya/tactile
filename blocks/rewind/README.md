# Rewind

A history ruler for long AI chats. Agent state: **History**. Gesture: **Drag**.

Idea from: rewind and checkpoints in coding agents (Claude Code, Kiro) and git branching, brought to plain chat, where the old path usually disappears behind a tiny edit arrow.

A quiet history ruler for long AI chats. Drag back to an earlier message, let go, and carry on from there. The later messages fold away, and Undo or Reset brings them back. Switch between All prompts, Key moments and Both.

![Rewind: drag back, watch later messages fold away, switch views, then undo](preview.gif)

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/rewind.json
```

By hand: `npm install motion lucide-react`, copy every `.ts` and `.tsx` file in this folder into one folder in your project. Needs Tailwind CSS v4. Add the `--tactile-*` tokens to your global CSS (or pass `fill`, which has them built in).

## Usage

```tsx
import Rewind from "@/components/rewind/Rewind";

<Rewind
  fill="dark"
  mode="both"
  messages={[
    { role: "user", text: "Plan a five-day trip." },
    { role: "assistant", text: "Food, culture or nature?" },
    {
      role: "user",
      text: "Lisbon, please.",
      checkpoint: { label: "Lisbon chosen" },
    },
  ]}
  onRewind={(to, ghosted) => truncateConversation(to)}
/>
```

`Rewind` keeps its own copy of the chat so you can try it as is. In a real product, treat it as the control: when `onRewind(to, ghosted)` fires, send only messages `1..to` to the model from then on. Messages set aside are never sent, so they cost no tokens and cannot steer replies.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` | `RewindMessage[]` | sample chat | `{ role, text, time?, preview?, checkpoint?: { label } }`. A checkpoint is a key moment. |
| `mode` | `"messages" \| "checkpoints" \| "both"` | `"both"` | All prompts, Key moments or Both. With no checkpoints it shows every message. |
| `screen` | `boolean` | `false` | Be the whole chat screen: fill the parent's height, with no card or switches. |
| `ruler` | `"scrub" \| "trim"` | `"scrub"` | Scrub keeps the whole chat on the ruler. Trim resizes it to what you kept when you let go. |
| `magnet` | `boolean` | `true` | In Both, pull the handle onto nearby key moments. |
| `glide` | `number` | `60` | 0–100. How softly the handle follows your finger. 0 is instant. |
| `fill` | `"light" \| "dark"` | inherit | Colour scheme. |
| `composer` | `boolean` | `true` | Reply box with the history button. Off in compact mode. |
| `showViews` | `boolean` | `true` | The view switch under the card. Off in compact mode. |
| `tooltips` | `boolean` | `true` | Names on Undo and Reset. Never shown in compact mode. |
| `defaultOpen` | `boolean` | `false` | Start with the ruler open. The clock button switches it on. |
| `autoplay` | `boolean` | `false` | Demo loop: rewind, then undo. Stops on first touch. On in compact mode. |
| `suggestion` | `string` | a sample line | One-tap new direction offered after going back. Empty hides it. |
| `reply` | `(text, path) => string` | canned | Returns the assistant's reply to a message you send. |
| `onRewind` | `(to, setAside) => void` | – | After going back. |
| `onJump` | `(to) => void` | – | After Undo or Reset. |
| `compact` | `boolean` | `false` | Shorter chat, for tiles and small panels. |

Checkpoints are yours to supply: by hand, by rule (every tool approval, say) or from your own model. The block has no AI backend of its own.

## Accessibility

- The ruler is a slider: arrow keys move one stop, Home and End jump.
- Undo, Reset, the history button and the view switch are buttons with labels.
- The current position and its preview are announced.
- With `prefers-reduced-motion`, nothing animates.
