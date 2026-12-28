# Rundown

What the agent changed, the few that need your eyes, and a way back.

Agent state: **Review**.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/rundown.json
```

## Use

`Rundown` draws what you send it. It does not undo anything itself: your app does, then updates the change's `status`.

```tsx
import Rundown from "@/components/rundown/Rundown";

<Rundown
  title="Fixed the login bug"
  changes={[
    {
      id: "session",
      title: "Made sessions last longer",
      where: "auth.ts",
      status: "review",
      undoable: true,
      before: ['maxAge: "30m"'],
      after: ['maxAge: "24h"'],
      checked: true,
      note: "tests pass with the new value.",
      linked: { count: 2, what: "tests" },
    },
  ]}
  steps={[{ label: "Found the cause", time: "1.6s" }, { label: "Ran the tests", time: "2.4s" }]}
  routine={{ count: 11, items: ["8 files formatted"] }}
  onKeep={(id) => mark(id, "kept")}
  onUndo={async (id) => {
    await revert(id);
    mark(id, "undone");
  }}
/>;
```

## Two styles

- `variant="timeline"` (default): every change on one line, under the dots of the steps that made them.
- `variant="ticker"`: a pill that rolls to the change you are deciding, with a segment for each. Press it to list them all.

They look like the Timeline and Ticker of AI running status, so the two sit well together. Neither block needs the other.

## From the run to the review

Pass `steps` with a `status` of `waiting`, `running` or `done` and Rundown shows the work first. Once every step is done it rests for a moment, then the review takes its place. Leave `steps` out to start with the review, or pass `intro={false}` to skip the rest.

## Undo is a promise you make

- A change says **Can't undo** unless you set `undoable: true`. Set it only if your app can really take it back.
- With `linked`, the button reads "Undo with 2 tests". Your `onUndo` must undo those as well.
- Return a promise from `onUndo`, `onRedo` or `onAsk` and the button shows "Working…" and ignores more presses. Reject it and the row says it didn't work.
- For a change that can't be undone, pass `onAsk` to offer "Ask for a fix".
- A button only shows when its callback is passed.

## Checked or assumed

Set `checked: true` or `checked: false` with a `note`, and the row reads "Checked: nothing imports it" or "Not checked: it looked unused". Leave `checked` out to show the note alone.

## Order

What can't be undone comes first, then what was assumed, then the order you sent. Deciding never moves a row. `defaultOpen` picks the row that opens first.

## Statuses

`review`, `kept`, `undone` and `asked`.

## Motion

- **Arrival:** finished steps shrink to dots and the line carries on into the changes. In the ticker, the segments empty and start again for your decisions.
- **Resting on Undo**, or focusing it, leans the diff toward its old value before you press.
- **Keep** draws a check and opens the next change.

## Accessibility

Changes are buttons in a list, and a live status gives the count. Closed changes are out of the tab order, and focus moves on with you. On touch there is no hover, so the button names what goes with an undo. Reduced motion goes straight to the review.

## Idea origin

People approve almost every permission prompt an agent shows, so more agents now act first. Rundown moves the check to where it still helps: after the work, sorted by what can hurt.
