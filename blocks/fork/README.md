# Fork

The question an agent asks when it can't go on without you. The recommended option is already picked, so one press on Continue is the fast path. Each option says what it does, the last row lets you type your own answer, and after you answer the card becomes a receipt with Change answer and Undo.

Agent state: **Needs input**.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/fork.json
```

## Use

```tsx
import Fork from "@/components/fork/Fork";

<Fork
  key={question.question}
  question={{
    question: "Which time works for the call?",
    why: "Asking because this sends Sam an invite.",
    options: [
      { id: "tue", label: "Tuesday, 10:00", effect: "Sends Sam an invite. Cancel any time." },
      { id: "wed", label: "Wednesday, 14:00" },
    ],
    recommended: "tue",
    cta: "Send invite",
  }}
  onAnswer={(answer) => agent.resume(answer)}
  onSkip={() => agent.skip()}
/>
```

Remount with a new `key` for each question.

## Answer format

The question's data picks the format. Set `type` to override.

| Data | Format |
| --- | --- |
| `options` | Pick one |
| `options` and `multiple: true` | Pick several |
| no `options` | Text |

A pick-one or pick-several list always ends with a row to type your own answer. If `type` is unknown or an option list is empty or broken, Fork falls back to a text field.

## Props

- `question`: the question, options, `recommended`, `cta`, `result`, `undoable`.
- `layout`: `card` or `line`.
- `status`, `answer`: control where the question is. Leave out and Fork tracks it.
- `onAnswer`, `onSkip`, `onChange`, `onUndo`: fire once per action.

## Accessibility

Pick one is a radio group and pick several is a checkbox group. Arrow keys change the choice, rows are 56px tall and buttons 48px. The receipt is announced politely. Reduced motion removes the slide and the demo loop.

## Idea origin

Claude Code, Cursor and Codex all ask questions with a picker, but none of them says what each option does, shows a pre-picked recommendation, or leaves a receipt. Fork adds those.
