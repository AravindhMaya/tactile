# Handoff

One task, and the helpers working on it side by side.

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
    { id: "eng", name: "Engineer", status: "working", detail: "Planning the API", progress: 0.4 },
    { id: "ux", name: "UX writer", status: "waiting", waitingOn: "PM", handover: "scope" },
  ]}
/>;
```

## The split

When it appears, the task card grows around one plain block, draws back, and the block parts into the helpers. Pass `intro={false}` to skip it, for example on older messages.

## A helper needs you

Give a helper `status: "needs-you"` and a `question`, and pass `onAnswer(helperId, answer)`. Its card becomes a button. Pressing it opens the question underneath, drawn by the Fork block (installed with this one), and fades the other cards while they carry on working. `onSkip(helperId)` is called if it is skipped.

## Reading what came back

Give a done helper a `report` and its card opens to show it in a neutral block, while the other cards fade. Press again to close. With a mouse it also closes 4 seconds after the pointer leaves; on touch, or while the keyboard is inside, it stays. Escape closes it.

## A helper fails

Give it `status: "failed"`, say why in `detail`, and pass `onRetry(helperId)`, `onStop(helperId)` or both. Its card goes neutral, with a red cross and "Failed", and opens to the reason with **Retry** and **Continue without it**, while the other cards fade and carry on.

A finished helper shows a green check in place of its dot.

## Work passed between helpers

Set `waitingOn` to another helper's name, and `handover` to what it needs. The card shows a tag: "After PM’s scope", then "Got PM’s scope" once it has started. There is nothing to press.

## Colour

Each helper has its own colour for its dot and progress. Only the helper that needs you, or the one you opened, has its card tinted in that colour. Red is kept for failure.

## Helper states

`queued`, `waiting` (with `waitingOn`), `working` (with `detail` and `progress` from 0 to 1), `needs-you`, `failed`, `stopped` and `done` (with `result`).

## Layout

From six helpers on, those that need you or have failed move to the top, and the finished ones fold into one "2 done" row that opens on press.

Up to three helpers stand side by side and four make a square. In a space under 340px, or with five or more, they stack as rows.

## Accessibility

Helpers are a list, and the group's line is a live status. Reduced motion skips the split and holds the wall tile still.

## Idea origin

Sub-agents in today's tools show as a list, a sidebar or a trace log. Handoff shows them inside the conversation.
