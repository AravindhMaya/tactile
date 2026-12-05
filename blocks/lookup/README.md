# Lookup

Select any words in an answer and ask about them on the side. Agent state: **Streaming**. Gesture: **Press**.

Idea from: margin comments in document editors, brought to AI chat, where one small "what does this mean?" usually pushes the whole conversation off course.

![Lookup: select a phrase, ask, watch the reply stream, minimize to a margin note and reopen it](preview.gif)

The side thread floats beside the excerpt (a bottom sheet on phones), streams its reply, and minimizes to a note in the margin. The main chat never moves, and side questions never enter its context.

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/lookup.json
```

By hand: `npm install motion lucide-react`, then copy every `.ts` and `.tsx` file in this folder except the tests. Needs Tailwind CSS v4. Add the `--tactile-*` tokens to your global CSS (or pass `fill`).

## Usage

```tsx
import Lookup from "@/components/lookup/Lookup";

<Lookup
  messages={[
    { id: "1", role: "user", text: "How do I make this feel instant?" },
    { id: "2", role: "assistant", text: "Start with optimistic updates." },
  ]}
  onAsk={async function* (prompt, { anchor, messageText, history, signal }) {
    const res = await fetch("/api/ask", {
      method: "POST",
      body: JSON.stringify({ prompt, quote: anchor.quote, messageText, history }),
      signal,
    });
    if (!res.ok || !res.body) throw new Error("Request failed");
    yield* res.body.pipeThrough(new TextDecoderStream());
  }}
/>
```

Without `onAsk`, a canned demo reply plays. `messages` are plain text; blank lines separate paragraphs.

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `messages` | `{ id, role, text }[]` | sample chat | The main conversation. |
| `onAsk` | `(prompt, context) => string \| Promise<string> \| AsyncIterable<string>` | demo | Answers a side question. |
| `onPick` | `(anchor) => void` | – | After the reader asks about an excerpt. |
| `onSend` | `(text) => void` | – | When the main composer sends. |
| `view` | `"select" \| "open" \| "minimized"` | `"select"` | Start state. The last two add a sample note. |
| `demoQuote` | `string` | `"optimistic updates"` | The words the sample note sits on. |
| `layout` | `"auto" \| "floating" \| "sheet"` | `"auto"` | Auto uses a sheet below 640px. |
| `speed` | `number` | `14` | Demo reply, words per second. |
| `fill` | `"light" \| "dark"` | inherit | Colour scheme. |
| `screen` | `boolean` | `false` | Fill the parent's height, with no card. |
| `compact` | `boolean` | `false` | Shorter, with no main composer or chips. |
| `showViews` | `boolean` | `true` | State switch under the chat. Off for `screen` and `compact`. |

## Accessibility

- Tab to a paragraph, press Enter to select it, Enter again to reach **Ask about this**.
- Escape minimizes. Delete or Backspace on a note removes it, with Undo.
- The side window is a non-modal dialog, so the chat stays readable.
- With `prefers-reduced-motion`, windows fade instead of springing.

## Limits

- Notes live in memory and are lost on reload.
- Browsers without the CSS Custom Highlight API underline the whole paragraph.
