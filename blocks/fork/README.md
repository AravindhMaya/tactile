# Fork

The clarifying questions an agent asks in a chat, one after another, each in the look that fits it. The recommendation is already highlighted, so one tap is the fast path. Answers stay in the thread as your messages.

Agent state: **Needs input**.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/fork.json
```

## Use

`Fork` is one question. Put it in the latest turn of your chat and remount it with a new `key` for each question.

```tsx
import Fork from "@/components/fork/Fork";

<Fork
  key={question.question}
  question={{
    question: "Where should I look?",
    suggest: "I’d go to Lisbon. It’s a direct flight of 3 hours, with good food and beaches. Sound right?",
    options: [
      { id: "lisbon", label: "Lisbon" },
      { id: "porto", label: "Porto" },
    ],
    recommended: "lisbon",
  }}
  focusOnMount
  onAnswer={(answer) => agent.reply(answer)}
  onSkip={() => agent.skip()}
/>;
```

`ForkChat` plays a whole conversation from a story (a request, the questions and a closing line). It is what the demo uses.

## The look follows the data

| Question | Look |
| --- | --- |
| Has `suggest` and a recommended option | A sentence with a Yes button and a button to show the other options |
| Short options | Pills. One tap sends. |
| Options with an `effect` or `detail` | A plain list with a Continue button |
| `multiple: true` | A checklist with Continue |
| No options | A text field |

Set `look` on the question or the component to override. A look that can't work falls back, for example a sentence with no recommendation becomes pills.

Every question has a way out: a type-your-own answer, or Skip.

## Props

- `question`: the text, `options` (`id`, `label`, `effect`, `detail`), `recommended`, `suggest`, `cta`, `more`, `placeholder`, `look`, `type`, `multiple`.
- `look`: `auto`, `sentence`, `chips` or `list`.
- `focusOnMount`: move focus to the first control. Use it for questions that follow an answer.
- `onAnswer`, `onSkip`, `onChange`, `onUndo`: each fires once per action.

## Accessibility

Pick one is a radio group and pick several is a checkbox group. Arrow keys change the choice, and every tap target is at least 44px. In `ForkChat` the thread is a live log. Reduced motion removes the slide and the demo loop.

## Idea origin

Claude Code, Cursor and Codex ask questions with a picker, but they show one format for every question, nothing says what each option does, and the answer doesn't read as part of the conversation. Fork lets each question take the look that suits it, keeps the recommendation highlighted, and leaves the answer in the thread.
