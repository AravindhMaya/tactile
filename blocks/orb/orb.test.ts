import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { QUALITY, advance, ease, newMotion, nextQuality, standInVoice, stillMotion, toState } from "./motion.ts";
import { amountFor, smallness } from "./fit.ts";
import { SETTINGS, THEMES, gradeColors, parseHex, pickColors, resolveSettings, toKind, toTheme, type OrbKind, type OrbTheme, type SettingName } from "./settings.ts";
import { meshPoints, noise, swarmPoints, threadPoints } from "./shapes.ts";

const plain = { saturation: 1, warmth: 0, contrast: 1 };

test("settings: gaps are filled, bad values fall back, wild ones are pulled in", () => {
  const s = resolveSettings({ depth: 99, rings: 2.6, glow: NaN, twist: "3" as never, density: -Infinity });
  assert.equal(s.depth, SETTINGS.depth.max);
  assert.equal(s.rings, 3);
  assert.equal(s.glow, SETTINGS.glow.start);
  assert.equal(s.twist, 0);
  assert.equal(s.density, SETTINGS.density.start);
});

test("settings: the block page offers the same ranges and defaults, and shows each one for the right forms", () => {
  type Control = { min: number; max: number; options?: { value: number }[]; when?: Record<string, string | string[]>; shuffle?: [number, number] };
  const { blocks } = JSON.parse(readFileSync(new URL("../../lib/registry.json", import.meta.url), "utf8"));
  const props = blocks.find((b: { slug: string }) => b.slug === "orb").props as { name: string; default: number; control?: Control }[];
  const fits = (when: Control["when"], values: Record<string, string>) => Object.entries(when ?? {}).every(([k, v]) => [v].flat().includes(values[k]!));
  for (const name of Object.keys(SETTINGS) as SettingName[]) {
    const { min, max, start, kinds }: { min: number; max: number; start: number; kinds?: OrbKind[] } = SETTINGS[name];
    const { control, default: first } = props.find((p) => p.name === name) ?? {};
    assert.ok(control, `${name} has a control`);
    const [low, high] = control.options ? [control.options[0]!.value, control.options.at(-1)!.value] : [control.min, control.max];
    assert.deepEqual([low, high, first], [min, max, start], name);
    for (const theme of Object.keys(THEMES) as OrbTheme[])
      for (const kind of THEMES[theme].kinds)
        assert.equal(fits(control.when, { theme, look: kind, pattern: kind }), !kinds || kinds.includes(kind), `${name} on ${kind}`);
    const [from, to] = control.shuffle ?? [min, max];
    assert.ok(from >= min && to <= max, `${name} shuffles inside its range`);
  }
});

test("themes: each keeps its own forms, and anything unknown falls back", () => {
  assert.equal(toTheme("nope"), "glow");
  assert.equal(toTheme("toString"), "glow");
  assert.equal(toKind("glow", "silk", "tide"), "silk");
  assert.equal(toKind("plain", "silk", "tide"), "tide");
  assert.equal(toKind("plain", "silk"), "drift");
  assert.equal(toKind("clay", "silk", "tide"), "clay");
  assert.deepEqual(pickColors("clay", ["#000", "red"]), ["#000", ...THEMES.clay.colors.slice(1)]);
});

test("colours: hex in both lengths, anything else is refused", () => {
  assert.deepEqual(parseHex("#f00"), [1, 0, 0]);
  assert.deepEqual(parseHex("#00FF00"), [0, 1, 0]);
  for (const bad of ["red", "#12", "", null, 5]) assert.equal(parseHex(bad), null);
});

test("grading: neutral changes nothing, 0 saturation is grey, warmth moves red and blue apart", () => {
  const blue = ["#3366cc", "#3366cc", "#3366cc"] as [string, string, string];
  gradeColors("glow", blue, plain, true)[0]!.forEach((c, i) => assert.ok(Math.abs(c - parseHex("#3366cc")![i]!) < 1e-9));
  const [r, g, b] = gradeColors("glow", blue, { ...plain, saturation: 0 }, true)[0]!;
  assert.ok(Math.abs(r - g) < 1e-9 && Math.abs(g - b) < 1e-9);
  const warm = gradeColors("glow", blue, { ...plain, warmth: 1 }, true)[0]!;
  assert.ok(warm[0] > parseHex("#3366cc")![0] && warm[2] < parseHex("#3366cc")![2]);
});

test("grading: glowing white is darkened on a light surface, so it can be seen", () => {
  const white = ["#ffffff", "#ffffff", "#ffffff"] as [string, string, string];
  assert.equal(gradeColors("glow", white, plain, true)[0]![0], 1);
  assert.ok(gradeColors("glow", white, plain, false)[0]![0] < 0.7);
  assert.equal(gradeColors("plain", white, plain, false)[0]![0], 1, "a solid ball keeps its colour");
});

test("motion: the same second looks the same at 30 and 120 frames a second", () => {
  const run = (fps: number) => {
    const m = newMotion();
    for (let i = 0; i < fps; i++) advance(m, "listening", 0.8, 1 / fps);
    return m;
  };
  const [slow, fast] = [run(30), run(120)];
  assert.ok(Math.abs(slow.voice - fast.voice) < 1e-6);
  assert.ok(Math.abs(slow.energy - fast.energy) < 0.02);
  assert.ok(Math.abs(slow.time - fast.time) < 1e-6);
});

test("motion: a voice rises faster than it falls", () => {
  const m = newMotion();
  advance(m, "speaking", 1, 0.1);
  const up = m.voice;
  m.voice = 1;
  advance(m, "speaking", 0, 0.1);
  assert.ok(up > 1 - m.voice);
});

test("motion: a level only counts while someone talks, and a bad one is silence", () => {
  for (const state of ["idle", "thinking"] as const) {
    const m = newMotion();
    advance(m, state, 1, 1);
    assert.equal(m.voice, 0);
  }
  const m = newMotion();
  advance(m, "listening", NaN, 1);
  assert.equal(m.voice, 0);
});

test("motion: thinking adds to its own clock, so leaving it never winds the shape back", () => {
  const m = newMotion();
  for (let i = 0; i < 60; i++) advance(m, "thinking", 0, 1 / 60);
  const wound = m.thinkTime;
  for (let i = 0; i < 60; i++) advance(m, "idle", 0, 1 / 60);
  assert.ok(m.thinkTime >= wound);
});

test("motion: unknown states are idle, and each still picture is its own", () => {
  assert.equal(toState("nope"), "idle");
  const stills = (["idle", "listening", "thinking", "speaking"] as const).map((s) => JSON.stringify(stillMotion(s)));
  assert.equal(new Set(stills).size, 4);
  assert.equal(ease(0, 1, 1000, 5), 1);
});

test("the stand-in voice stays between 0 and 1", () => {
  for (let t = 0; t < 60; t += 0.05) for (const s of ["listening", "speaking"] as const) assert.ok(standInVoice(s, t) >= 0 && standInVoice(s, t) <= 1);
});

test("quality: steps down one at a time on a slow device and stops at the last", () => {
  assert.equal(nextQuality(0, 16), 0);
  assert.equal(nextQuality(0, 40), 1);
  assert.equal(nextQuality(QUALITY.length - 1, 90), QUALITY.length - 1);
});

test("shapes: every point sits on the sphere", () => {
  for (const points of [meshPoints(40), threadPoints(40), swarmPoints(14000)]) {
    assert.equal(points.length % 3, 0);
    for (let i = 0; i < points.length; i += 3) assert.ok(Math.abs(Math.hypot(points[i]!, points[i + 1]!, points[i + 2]!) - 1) < 1e-5);
  }
  assert.equal(threadPoints(50).length % 6, 0);
});

test("shapes: a thousand particles already cover both halves of the sphere", () => {
  const some = swarmPoints(1000);
  let up = 0;
  for (let i = 1; i < some.length; i += 3) if (some[i]! > 0) up += 1;
  assert.ok(Math.abs(up - 500) < 30);
  assert.ok(noise(999).every((v) => v >= 0 && v < 1));
});

test("small orbs: fewer rows at every step down, never more than asked for", () => {
  const rows = [24, 48, 96, 180, 300].map((size) => amountFor("mesh", size, { density: 104, particles: 7000 }));
  assert.deepEqual([...rows].sort((a, b) => a - b), rows);
  assert.ok(rows[0]! >= 10 && rows[0]! < 16);
  assert.equal(amountFor("mesh", 640, { density: 50, particles: 1 }), 50);
  assert.equal(amountFor("clay", 300, { density: 50, particles: 1 }), 0);
  assert.deepEqual([24, 180, 640].map(smallness), [1, 0, 0]);
});
