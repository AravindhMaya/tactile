# Stop Line

The agent's plan with a line across it. It works up to the line, then shows you what it made.

Agent state: **Approval**.

![Stop Line: the agent stops at the line, one invoice is left out, then the line moves down and the rest are sent](preview.gif)

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/stop-line.json
```

## Use

`StopLine` draws what you send it. **Your app must really hold the agent at the line.** The component can't stop anything by itself.

```tsx
import StopLine from "@/components/stop-line/StopLine";

<StopLine
  steps={[
    { id: "find", label: "Find overdue invoices", status: "done", detail: "14 found", check: "You check the invoices" },
    { id: "write", label: "Write the reminders", status: "running", detail: "9 of 14", check: "You check the drafts" },
    { id: "send", label: "Send the emails", undoable: false, verb: "Send" },
  ]}
  items={[
    { id: "harlow", label: "Harlow & Co", meta: "$6,400", why: "Asked to pay on January 15" },
    { id: "rowan", label: "Rowan Logistics", meta: "$5,120" },
  ]}
  stop={stop}
  onStop={setStop}
  onLeaveOut={(id, out) => mark(id, { out })}
/>;
```

## Where it can stop

- Only after a step with a `check`. If there is nothing to look at, there is no reason to stop.
- It starts above the first step with `undoable: false`, so nobody has to place it. Without such a step it starts at the last check.
- `stop` is the id of the step to stop after. `null` runs to the end. Leave it out to use the safe place.
- An id it doesn't know falls back to the safe place, never to the end.
- It can't move above work that has begun.

## At the line

- Items with a `why` come first. The rest fold into "Show 11 that look normal". `list="all"` shows everything.
- Your app decides what is unusual and sends the reason. The component never guesses.
- The button reads "Send 13", from the next step's `verb` and the items still in. It moves the line to the next place and calls `onStop`.
- With nothing left, the button is off and the line can't go down.
- Wait a moment before you start a step that can't be undone, so the line can be pulled back. The demo waits 1.6 seconds.

## Moving it

- Drag the line anywhere along its length. The six dots show that it moves.
- Or tap it, and the places it can stop become buttons.
- `grip="hover"` hides the dots until the pointer is on the line. Touch screens always show them.

## Accessibility

The line is a slider. Arrow keys move it one place, Home and End go to the first and last, Enter lists the places as buttons, and Escape closes them. A live status says why it stopped. After the button is pressed, focus moves to the line. With reduced motion nothing slides, and the wall tile holds still.

## Idea origin

Agents ask before every step, or never. Stop Line borrows the painted line on a road: you can see ahead of time where it will stop.
