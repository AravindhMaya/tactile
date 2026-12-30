import { expect, test } from "./helpers";

const CASES = [
  "rewind-empty",
  "rewind-one",
  "rewind-compact-empty",
  "rewind-long",
  "run-empty",
  "run-empty-ticker",
  "run-empty-timeline",
  "run-empty-deck",
  "run-one",
  "run-long",
  "bar-long",
  "bar-empty-list",
  "bar-code-long",
  "bar-rows-long",
  "bar-move-long",
  "tick-weird",
  "tick-nan",
  "glyph-bad",
  "glyph-long",
  "voice-nan",
  "killer-long",
  "lookup-empty",
  "layer-empty",
  "label-bad",
  "label-long",
  "reel-bad",
  "answer-empty",
  "answer-bad",
  "answer-long",
  "answer-apps",
  "answer-cutoff",
  "trails-bad",
  "trails-max",
  "tether-bad",
  "tether-max",
  "fork-empty",
  "fork-bad",
  "fork-long",
  "fork-many-none",
  "fork-sentence-long",
  "fork-chips-long",
  "forkchat-empty",
  "forkchat-bad",
  "talk-empty",
  "talk-live-empty",
  "talk-long",
  "talk-live-long",
  "talk-bad",
  "handoff-empty",
  "handoff-bad",
  "handoff-long",
  "handoff-many",
  "handoff-crowd",
  "stop-empty",
  "stop-bad",
  "stop-long",
  "stop-many",
  "intake-empty",
  "intake-bad",
  "intake-long",
  "intake-many",
  "intake-fail",
  "rundown-empty",
  "rundown-bad",
  "rundown-long",
  "rundown-long-ticker",
  "rundown-many",
  "rundown-fail",
  "orb-bad",
  "orb-24",
  "orb-max",
  "orb-tiny",
  "orb-call",
];

for (const id of CASES) {
  test(`messy data: ${id}`, async ({ page }) => {
    const logged: string[] = [];
    page.on("console", (m) => m.type() === "error" && logged.push(m.text()));
    await page.setViewportSize({ width: 360, height: 700 });
    await page.goto(`/stress#${id}`);
    await page.waitForTimeout(800);
    await expect(page.locator("#crash")).toHaveCount(0);
    await expect(page.locator("main > *").first()).toBeAttached();
    expect(logged).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
