# Rewind

A time-machine bar for long AI chats. Agent state: **History**. Gesture: **Drag**.

Idea from: rewind and checkpoints in coding agents (Claude Code, Kiro) and git branching, brought to plain chat, where the old path usually disappears behind a tiny edit arrow.

Drag the handle back to the moment a chat went right, let go, and carry on in a new direction. Nothing is deleted: the later messages become a **ghost branch** under the bar. Hover a branch to preview any message on it, click to jump there. Checkpoints mark the turning points, and hovering one tells you what happened there.

![Rewind: hover a checkpoint, drag back, release, then jump back along the ghost branch](preview.gif)

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/rewind.json
```

By hand: `npm install motion lucide-react`, copy `Rewind.tsx` into your project. Needs Tailwind CSS v4. Add the `--tactile-*` tokens to your global CSS (or pass `fill`, which has them built in).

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
      checkpoint: { label: "Lisbon chosen", summary: "Compared two cities, went with Lisbon.", kind: "change" },
    },
  ]}
  onRewind={(to, ghosted) => truncateConversation(to)}
/>
```

`Rewind` keeps its own copy of the chat so you can try it as is. In a real product, treat it as the control: when `onRewind(to, ghosted)` fires, send only messages `1..to` to the model from then on. The ghost is just stored text on your side; it costs no tokens and cannot steer replies.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` | `RewindMessage[]` | sample chat | `{ role, text, checkpoint? }`. `checkpoint` is `{ label, summary?, kind? }`, where `kind` is `"decision"` (dot) or `"change"` (diamond). |
| `mode` | `"messages" \| "checkpoints" \| "both"` | `"both"` | A tick per message (the site control calls these Ticks, Marks, Both), only checkpoints (the handle snaps between them), or both. With no checkpoints it falls back to messages. |
| `magnet` | `boolean` | `true` | Pull the handle gently onto nearby checkpoints. |
| `glide` | `number` | `60` | 0–100. How softly the handle follows your finger. 0 is instant. |
| `fill` | `"light" \| "dark"` | inherit | Colour scheme. |
| `composer` | `boolean` | `true` | Reply box with the rewind button under it. Off in compact mode. |
| `defaultOpen` | `boolean` | `true` | Start with the timeline open. |
| `autoplay` | `boolean` | `false` | Demo loop: rewind, show the ghost, jump back. Stops on first touch. On in compact mode. |
| `suggestion` | `string` | a sample line | One-tap new direction offered right after a rewind. Empty hides it. |
| `reply` | `(text, path) => string` | canned | Returns the assistant's reply to a message you send. |
| `onRewind` | `(to, ghosted) => void` | – | After a rewind lands. |
| `onJump` | `(to) => void` | – | After jumping to another path. |
| `compact` | `boolean` | `false` | Shorter chat, for tiles and small panels. |

Checkpoints are yours to supply: by hand, by rule (every tool approval, say) or from your own model. The block has no AI backend of its own.

## Accessibility

- The bar is a slider: arrow keys move one message, Home and End jump, Enter rewinds, Escape cancels.
- Checkpoint summaries show on keyboard focus as well as hover; the current message and checkpoint are announced.
- Ghost branches are buttons: Enter jumps to the end of that path.
- With `prefers-reduced-motion`, the handle moves without easing, fades are instant and branches are not drawn in.
