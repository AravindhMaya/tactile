# Approval bar

One bar for "may I?" moments in any product. Agent state: **Approval**. Gesture: **Press**.

Idea from: the Run / Always / Skip prompts in coding agents, made domain-free so the same bar works for money, messages, robots and admin.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/approval-bar.json
```

By hand: `npm install motion lucide-react`, copy every `.ts` and `.tsx` file here (not the test). Needs Tailwind CSS v4.

## Usage

```tsx
import ApprovalBar from "@/components/approval-bar/ApprovalBar";

<ApprovalBar
  request={{ icon: "code", title: "Run tests", meta: "npm test", verb: "Run", risk: "low", covers: "npm test" }}
  status={status}
  scopeStyle="button"
  onDecide={({ approved, scope }) => respond(approved, scope)}
/>
```

Give it a new `key` for each new request.

Each status takes one answer: after a press, `onDecide` won't fire again until you change `status` (or the `key`). Move it to `"running"` or `"failed"` when your request returns.

## With the AI SDK

Two files in [`recipes/ai-sdk`](../../recipes/ai-sdk) give you a working chat that asks before a tool runs, including "Always allow for this task". Written for AI SDK 7. Set `AI_MODEL` and your provider key.

```bash
npm install ai @ai-sdk/react zod
```

## Rules built in

- Details are open by default; `defaultOpen={false}` gives a slim bar.
- `risk: "high"` needs a hold, and can only be allowed once. Collapsed, its button reads Review.
- `"button"` (default): Allow once, plus "Always allow for this task". `"menu"` and `"switch"` offer every scope.
- "Always" only appears when `covers` says what it covers.
- In lists, flagged items start unticked.

These are interface rules only. Enforce permissions on your server.

## Props

| Prop | Type | Default |
| --- | --- | --- |
| `request` | `ApprovalRequest` | required |
| `status` | `"loading" \| "pending" \| "running" \| "done" \| "denied" \| "failed" \| "expired"` | `"pending"` |
| `scopeStyle` | `"button" \| "menu" \| "switch"` | `"button"` |
| `checkPosition` | `"start" \| "end"` | `"start"` |
| `detailsPosition` | `"below" \| "above"` | `"below"` |
| `defaultOpen` | `boolean` | `true` |
| `fill` | `"light" \| "dark"` | inherit |
| `onDecide`, `onRetry`, `onUndo` | callbacks | – |

`request.content.kind`: `code`, `rows`, `move`, `message` (editable), `route`, `list`.

## Accessibility

Everything works by keyboard. Hold with Space or Enter; screen readers press twice. The scope menu takes arrow keys and Escape. Status changes are announced. Reduced motion stops the spinner and the entrance.
