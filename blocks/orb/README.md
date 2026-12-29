# Orb

An assistant visualizer you tune live. Five forms (dots, glass, pearl, wave, ring) show whether the assistant is idle, listening, thinking or speaking.

```tsx
import Orb from "./Orb";

<Orb state="listening" form="dots" level={micLevel} />
```

- `Orb.tsx`: the canvas component. It only draws; it never touches the microphone.
- `engine.ts`: motion maths with no DOM (state moods, energy, outline). Tested.
- `draw.ts` picks the form; each form is its own small file (`dots.ts`, `glass.ts`, `pearl.ts`, `wave.ts`, `ring.ts`). `utils.ts` and `types.ts` are shared.
- `useMicLevel.ts`: optional. Reads the microphone into a ref, so the orb follows your real voice without re-rendering.
- `OrbBlock.tsx`: the playground wrapper used on the site.

States: `idle` breathes, `listening` follows `level`, `thinking` sweeps its colours, `speaking` follows `level` faster. Without a `level`, the orb plays a stand-in voice.

- Respects reduced motion: it draws one still frame per state and stops.
- Pauses off screen, caps pixel density at 2, resizes with its parent.
- Name it with `label`; announce state changes with your own live region.

Idea from: voice-assistant orbs in current voice products and stock vector sets (dot meshes, glass bubbles, waveform spheres). The drawing code here is original.
