# AI running status

A live list of the steps an AI is working through. Agent state: **Tool use**. Gesture: **Hover**.

Idea from: the step-by-step "working…" lists in agent chat UIs, made compact so the newest step leads and the rest tuck behind.

Steps appear one at a time with a spinner, then a checkmark and how long each took. A line above sums up progress and the last item reads Done. Four styles: Stack, Ticker, Timeline and Deck.

> Preview: add `preview.gif` here (one clip per style).

## Install

With shadcn:

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/ai-running-status.json
```

By hand: `npm install motion lucide-react`, copy every `.ts` and `.tsx` file in this folder into one folder in your project. Needs Tailwind CSS v4. Add the `--tactile-*` tokens to your global CSS (or pass `fill`, which has them built in).

## Usage

```tsx
import AiRunningStatus from "@/components/ai-running-status/AiRunningStatus";

<AiRunningStatus
  variant="timeline"
  fill="dark"
  title="Fixing invoice rounding"
  steps={[
    { label: "Found the cause", detail: "src/billing/invoice.ts · line 84", more: { text: "Each line is rounded before tax.", chips: ["Searched 12 files"] } },
    { label: "Fixing the rounding", detail: "Editing invoice.ts" },
  ]}
/>
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"stack" \| "ticker" \| "timeline" \| "deck"` | `"stack"` | Look and motion. |
| `showStyles` | `boolean` | `true` | Style switcher under the widget. Off in compact mode. |
| `fill` | `"light" \| "dark"` | inherit | Colour scheme. |
| `stroke` | `boolean` | `false` | Thin border around the cards. |
| `speed` | `number` | `100` | How fast steps advance, 50–300 %. |
| `visible` | `number` | `2` | Steps that stay readable when collapsed, 1–5. Older ones peek out behind. Ticker ignores it. |
| `title` | `string` | `"Thinking it through"` | What the agent is working on, before the step count. |
| `doneLabel` | `string` | `"All done, here you go"` | Label of the last item. |
| `doneDetail` | `string` | – | Result under the last item. |
| `showDetail` | `boolean` | `false` | Show the small second line under each step. Off keeps just the headline. |
| `bounce` | `number` | `30` | 0–100. Capped to a soft spring. |
| `steps` | `(string \| StatusStep)[]` | sample run | `{ label, detail?, more?, ms? }`. `label` is the headline, `detail` the exact place under it, `more` (`{ text?, code?, chips? }`) opens on hover, focus or tap. |
| `showReplay` | `boolean` | `true` | Replay button. Off in compact mode. |
| `loop` | `boolean` | `false` | Restart after finishing. On in compact mode. |
| `compact` | `boolean` | `false` | For tiles and chat bubbles. |
| `replayKey` | `string \| number` | – | Change it to start over. |
| `onDone` | `() => void` | – | Called when the last step finishes. |

Steps are simulated from the props: no server, no stored data. To show a real run, replace `useRun` with your own status feed.

## Accessibility

- Hover, keyboard focus or a tap opens it; Esc, leaving or a second tap closes it.
- A polite live region announces each step ("Step 2 of 4: Searching files") and Done.
- With `prefers-reduced-motion`, slides and spins become quick fades.
- Long step names end in "…".
