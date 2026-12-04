import assert from "node:assert/strict";
import { test } from "node:test";
import { PRESETS, createMorph, match, type Preset } from "./engine.ts";
import { distance } from "./geometry.ts";
import * as all from "./icons/index.ts";
import type { Icon } from "./types.ts";

const icons: Icon[] = Object.values(all);
const run = (m: ReturnType<typeof createMorph>, frames: number) => {
  for (let i = 0; i < frames; i++) m.tick(1 / 60);
};

test("matching uses every stroke exactly once", () => {
  for (const a of icons)
    for (const b of icons.filter((i) => i.strokes.length === a.strokes.length))
      assert.equal(new Set(match(a.strokes, b.strokes)).size, b.strokes.length);
});

test("every same-count change ends on the new icon, in every preset", () => {
  for (const preset of Object.keys(PRESETS) as Preset[])
    for (const a of icons)
      for (const b of icons.filter((i) => i !== a && i.strokes.length === a.strokes.length)) {
        const moved = createMorph(a, { preset, loop: false }), still = createMorph(b, { loop: false });
        moved.to(b);
        run(moved, 360);
        const ends = (d: string) => d.slice(1).split("L").map((p) => p.split(" ").map(Number) as [number, number]);
        moved.frame().forEach((s, i) => {
          const got = ends(s.d), want = ends(still.frame()[i]!.d);
          // The path may run the other way round, so compare nearest points.
          for (const p of got) assert.ok(Math.min(...want.map((q) => distance(p, q))) < 0.2, `${a.name} to ${b.name}`);
        });
      }
});

test("a different stroke count swaps without animating", () => {
  const m = createMorph(all.search);
  m.to(all.chart);
  assert.equal(m.frame().length, 5);
});

test("motion options are not shared between instances", () => {
  const a = createMorph(all.search, { loop: false }), b = createMorph(all.search);
  run(a, 30);
  run(b, 30);
  assert.notEqual(a.frame()[0]!.d, b.frame()[0]!.d);
});
