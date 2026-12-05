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

## Add it to your chat

Wrap the chat's scroll area and mark each answer with `data-message-id`. Everything else stays yours.

```tsx
import LookupLayer from "@/components/lookup/LookupLayer";

<LookupLayer
  className="h-full"
  initialThreads={saved}
  onThreadsChange={save}
  onAsk={async function* (prompt, { anchor, messageText, history, signal }) {
    const res = await fetch("/api/ask", {
      method: "POST",
      body: JSON.stringify({ prompt, quote: anchor.quote, messageText, history }),
      signal,
    });
    if (!res.ok || !res.body) throw new Error("Request failed");
    yield* res.body.pipeThrough(new TextDecoderStream());
  }}
>
  <YourScrollingChat>
    {messages.map((m) => (
      <div key={m.id} data-message-id={m.role === "assistant" ? m.id : undefined}>
        <YourMarkdown text={m.text} />
      </div>
    ))}
  </YourScrollingChat>
</LookupLayer>
```

- Give the layer a bounded height, with scrolling inside it.
- Leave 64px free to the right of answers for margin notes. Without it, notes become dots on the text.
- Message ids must be stable. For keyboard users, put `tabIndex={0}` on paragraphs: Enter selects one.
- `onThreadsChange` fires on every streamed chunk, so debounce slow storage.
- Without `onAsk`, a canned demo reply plays.

| Layer prop | Description |
| --- | --- |
| `onAsk`, `onPick`, `speed`, `layout`, `fill` | As in the table below. |
| `initialThreads` | Saved notes, read once on mount. |
| `onThreadsChange` | `(threads) => void`, to save them. |
| `compact`, `className` | Hide the quick chips; style the wrapper. |

## Demo chat

`Lookup` is a small plain-text chat built on the layer, used for the preview:

```tsx
import Lookup from "@/components/lookup/Lookup";

<Lookup />
```

## Demo chat props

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
| `autoplay` | `boolean` | `compact` | Play the flow on a loop until the reader steps in. |
| `showViews` | `boolean` | `true` | State switch under the chat. Off for `screen` and `compact`. |

## Accessibility

- Tab to a paragraph, press Enter to select it, Enter again to reach **Ask about this**.
- Escape minimizes. Delete or Backspace on a note removes it, with Undo.
- The side window is a non-modal dialog, so the chat stays readable.
- With `prefers-reduced-motion`, windows fade instead of springing.

## Limits

- Notes live in memory and are lost on reload.
- Browsers without the CSS Custom Highlight API underline the whole paragraph.
