# Agent Glyph

A status icon that reshapes itself as the agent moves from one thing to the next. Agent state: **Thinking**.

![Agent Glyph flowing between thinking, searching, reading, writing, running and done](preview.gif)

```tsx
<AgentGlyph state={agent.state} icons={{ searching: "magnifier" }} compact />
```

- States: `thinking`, `searching`, `reading`, `writing`, `running`, `done`, `approval`, `error`. Any state can follow any other.
- Leave `state` unset for the demo, with pickers for state and icon (arrow keys switch state).
- Every icon is the same three strokes, so nothing appears or vanishes. Each point is a spring that keeps its speed.
- A state is held for at least 0.9s; if several arrive, the latest wins.
- Respects reduced motion (icons swap without moving). No animation library.

Add an icon in `glyph.ts`: three strokes of 64 points, same grid, closed shapes starting at the top.

Inspiration: spoke spinners in AI chat apps, and hamburger-to-X button morphs. MIT.

## Install

```bash
npx shadcn@latest add https://tactile-beta.vercel.app/r/agent-glyph.json
```

## Props

| Prop | Default | What it does |
| --- | --- | --- |
| `state` | demo | `thinking`, `searching`, `reading`, `writing`, `running`, `done`, `approval`, `error`. Anything else reads as thinking. |
| `text` | per state | Status line. `""` shows the icon alone. |
| `icons` | – | Pick the icon per state. |
| `compact` | `false` | Hide the pickers. Use it in a product. |
| `bare` | `false` | No pill. |
| `size` | `28` | Icon size in px. |
| `fill` | `"light"` | `"light"` or `"dark"`. |
