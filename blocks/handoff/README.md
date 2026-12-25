# Handoff

One task splits into helpers that work side by side, then folds back into one. Press a helper to see what it is doing, answer its question, give it a new instruction, stop it or retry it.

Agent state: **Handoff**.

![Handoff](./preview.gif)

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/handoff.json
```

## Use

`Handoff` draws what you send it. It does not run agents: your app does, and passes their state in.

```tsx
import Handoff from "@/components/handoff/Handoff";

<Handoff
  title="Plan the new checkout flow"
  helpers={[
    { id: "pm", name: "PM", status: "done", result: "Scope ready" },
    { id: "eng", name: "Engineer", status: "needs-you", question: { text: "Which provider?", options: ["Stripe", "Adyen"] } },
    { id: "ux", name: "UX writer", status: "waiting", waitingOn: "PM" },
  ]}
  onAnswer={(id, answer) => agents.answer(id, answer)}
  onSend={(id, text) => agents.send(id, text)}
  onStop={(id) => agents.stop(id)}
  onRetry={(id) => agents.retry(id)}
/>;
```

A control without a callback is not shown, so pass only what your agents can do.

To let people bring someone in, pass who is available:

```tsx
<Handoff
  {...props}
  available={[{ id: "qa", name: "QA", task: "List the edge cases" }]}
  onAdd={(who, task) => agents.add(who.id, task)}
/>
```

A question or a failure opens its helper by itself (`autoOpen={false}` turns that off). A helper with `waitingOn` is linked to the one it needs; keep the value after it starts so the handover stays drawn.

## Helper states

`queued`, `waiting` (with `waitingOn`), `working` (with `detail` and `progress` from 0 to 1), `needs-you` (with `question`), `failed`, `stopped` and `done` (with `result`).

The group folds up once every helper is done or stopped. A failed helper keeps it open until you retry it or continue without it.

## Layout

Up to three helpers stand side by side and four make a square. In a space under 340px, or with five or more, they stack as rows and the details open under the row you pressed. From nine, finished helpers fold into a count.

The handover lines show between cards in the same row. In stacked rows, the card says who it is waiting on.

## Accessibility

Each helper is a button with its details below it. The group's line is a live status, so a question or a failure is announced. Controls are reachable by keyboard, and reduced motion removes the split and the fold.

## Idea origin

Sub-agents in today's tools show as a list, a sidebar or a trace log. Handoff shows the split and the return inside the conversation, and lets you act on one helper without stopping the rest.
