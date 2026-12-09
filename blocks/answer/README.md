# Answer

An agent's answer that shows where each claim came from, what it used, and what to do next, without getting in the way of reading. Agent state: **Streaming**. Gesture: **Hover**.

![Answer: a status line, new sentences settling in, source pills by origin, a hover card with the exact passage, and the summary opening your connected apps](preview.gif)

Idea from: the source chips in Claude, ChatGPT, Perplexity and Copilot, kept as they are but with real page titles, the exact passage, and an origin on every pill, plus the one thing none of them show: what the agent used from your own apps, and what it only guessed.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/answer.json
```

By hand: `npm install lucide-react`, copy every `.ts`, `.tsx` and `.css` file here (not the test, not `AnswerBlock.tsx` or `samples.ts`, which are the demo). Needs Tailwind CSS v4 only for the demo; `Answer` itself uses `answer.css`.

## Usage

```tsx
import Answer from "@/components/answer/Answer";

<Answer
  sentences={[
    { text: "Your refund was issued on Dec 3.", sources: [{ title: "Order 4821", url: "https://orders.example.com/4821", passage: "Refund of $48.20 was issued on Dec 3.", match: "issued on Dec 3" }] },
    { text: "So it should arrive by Dec 8.", calculated: "Dec 3 plus 5 business days." },
  ]}
  status="writing"
  statusText="Checking the refund"
  onStop={stop}
/>
```

Add sentences as they arrive and move `status` along: `waiting`, `working`, `writing`, `done`, `stopped`, `cutoff`. Give each new answer its own `key`.

## What a finished answer shows

- **Pills by origin.** The web shows the site's icon. Your own connected apps show a person icon. A worked-out claim shows a calculator. A sentence with no source ends in a dashed **Guess** pill.
- **A summary line** ("5 sources · 1 guess · checked 2h ago") with your **next steps** beside it. Pass `actions`, `checked`.
- **The detail behind it** opens under the answer, or as a bottom sheet on a phone: your connected apps and what was read (`connected`), the web pages, what was worked out, and what has no source. An app that is needed but not connected gets a **Connect** button (`onConnect`).

```tsx
<Answer
  sentences={sentences}
  status="done"
  connected={[{ name: "Shop orders", state: "used", note: "Read order 4821" }, { name: "Card issuer", state: "off", note: "Needed to check if the credit is held" }]}
  actions={[{ label: "Call issuer", href: "https://support.issuer.example/contact" }]}
  checked="2h ago"
  onConnect={connect}
/>
```

Mark a source `origin: "you"` and give it `read` to say it came from one of your apps. Left out, `connected` lists the apps your sources came from.

## Rules built in

- **Only what arrives animates.** Sentences that are already there when the answer first appears are shown at once, so reopening a chat or showing a cached answer never replays. Only the last 3 words of each new sentence fade and sharpen, all at the same moment, with no movement.
- `pills="paragraph"` moves the pills to the end of each paragraph (mark the last sentence of a paragraph with `break: true`). One pill covers every source in the paragraph, paged "1 of 4". A calculated claim still gets its own pill.
- `pills="stack"` is the paragraph pill with up to 3 site icons overlapped and no name (a count if there are more). Same card.
- A sentence ends in a pill when it has `sources` or `calculated`. Sources win. Two sources show a pager ("1 of 2").
- The status line folds away when the answer is done. A stopped or cut-off answer keeps it.
- A sentence with no source gets a **Guess** pill once the answer is finished. Set `claim: false` on lead-ins and greetings so they aren't marked.
- Only `http` and `https` addresses become links or icons.

## Icons and privacy

Each pill shows the site's own icon, loaded from `https://<site>/favicon.ico` with no referrer, and falls back to the site's first letter. This tells that site a reader's browser is showing the answer. To load icons yourself, pass `icon` on each source (an address you control), or `icon: null` for a letter.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `sentences` | `Sentence[]` | required |
| `status` | `"waiting" \| "working" \| "writing" \| "done" \| "stopped" \| "cutoff"` | `"done"` |
| `statusText` | `string` (your wording while working) | – |
| `animate` | `boolean` | only while the answer is being written |
| `blur` | `number`, 0 to 12 px | `4` |
| `tailWords` | `number`, 0 to 8 | `3` |
| `showName` | `boolean` | `true` |
| `pills` | `"sentence" \| "paragraph" \| "stack"` | `"sentence"` |
| `actions` | `{ label, icon?, onClick?, href? }[]` | – |
| `connected` | `{ name, state: "used" \| "idle" \| "off", note?, access? }[]` | apps from your sources |
| `checked` | `string` | – |
| `onConnect` | `(name) => void` | – |
| `onStop`, `onRetry` | callbacks | – |
| `announce` | `boolean` | `true` |
| `fill` | `"light" \| "dark"` | inherit |

`Source`: `title`, `url`, and optionally `siteName`, `date`, `passage`, `match` (the part of `passage` to highlight), `icon`, `origin` (`"you"` for your own apps), `read` (what was read).

## Accessibility

Pills are buttons: Enter or Space opens the details, Escape closes them and returns focus. Status changes are announced in fixed words, so a phrase that changes every second isn't read out each time. Below 640px the details rise from the bottom with a close button. Reduced motion shows words without fading and stops the spinner.
