import assert from "node:assert/strict";
import { test } from "node:test";
import { ICONS, STATES, createGlyph, type GlyphState, type IconName } from "./glyph.ts";

test("every state change settles with finite points", () => {
  const all = (Object.keys(STATES) as GlyphState[]).flatMap((s) => STATES[s].icons.map((i): [GlyphState, IconName] => [s, i]));
  const g = createGlyph("thinking", "loop");
  for (const [state, icon] of all) {
    assert.ok(ICONS[icon]);
    g.request(state, icon);
    for (let i = 0; i < 90; i++) g.tick(1 / 30);
    for (const stroke of g.frame()) assert.doesNotMatch(stroke.d, /NaN|Infinity/);
  }
});
