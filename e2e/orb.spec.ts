import type { Page } from "@playwright/test";
import { expect, open, test } from "./helpers";

const orb = (page: Page) => page.getByRole("region", { name: "Orb preview" }).getByRole("img", { name: /^Assistant/ });

const FORMS = [
  ...["mesh", "threads", "silk", "curtain", "swarm"].map((look) => ["glow", `look=${look}`]),
  ...["drift", "fold", "tide"].map((pattern) => ["plain", `pattern=${pattern}`]),
  ["gradient", ""],
  ["clay", ""],
];
for (const [theme, form] of FORMS) {
  test(`orb: ${theme} ${form} paints a picture and moves`.replace("  ", " "), async ({ page }) => {
    await open(page, "orb", `?theme=${theme}&${form}&state=speaking`);
    await expect(orb(page)).toHaveAttribute("data-state", "speaking");
    // A blank square squeezes to almost nothing. A drawn one doesn't.
    const first = await orb(page).screenshot();
    expect(first.length).toBeGreaterThan(6000);
    await expect.poll(async () => (await orb(page).screenshot()).equals(first)).toBe(false);
  });
}

test("orb: stays round at every size, also the size a new canvas starts with", async ({ page }) => {
  for (const size of [24, 300, 420]) {
    await open(page, "orb", `?size=${size}`);
    await expect.poll(() => orb(page).evaluate((el) => (el as HTMLCanvasElement).width - (el as HTMLCanvasElement).height)).toBe(0);
  }
});

test("orb: the state switch drives it, and the panel follows the theme and the look", async ({ page }) => {
  await open(page, "orb");
  const theme = page.getByRole("group", { name: "Theme" });
  const slider = (name: string) => page.locator("aside").getByLabel(name, { exact: true });
  await page.getByRole("group", { name: "State" }).getByRole("button", { name: "Thinking" }).click();
  await expect(orb(page)).toHaveAccessibleName("Assistant thinking");
  await expect(slider("Fold depth")).toHaveCount(1);
  await page.getByRole("combobox", { name: "Look" }).selectOption("swarm");
  await expect(slider("Fold depth")).toHaveCount(0);
  await expect(slider("Rings")).toHaveCount(1);
  await theme.getByRole("button", { name: "Gradient" }).click();
  await expect(page.getByRole("combobox", { name: "Look" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Coral" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Aurora" })).toHaveCount(0);
  await theme.getByRole("button", { name: "Plain" }).click();
  await expect(page.getByRole("group", { name: "Pattern" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Persimmon" })).toHaveAttribute("aria-pressed", "true");
});

test("orb: a link that only names the theme brings its colours", async ({ page }) => {
  await open(page, "orb", "?theme=clay");
  await expect(page.getByRole("button", { name: "Terracotta" })).toHaveAttribute("aria-pressed", "true");
});

test("orb: the switches fit one row each on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "orb");
  for (const name of ["State", "Theme"]) expect((await page.getByRole("group", { name }).boundingBox())!.height).toBeLessThan(40);
});

test("orb: shuffle changes the settings and can be taken back", async ({ page }) => {
  await open(page, "orb", "?look=silk");
  await page.locator("summary", { hasText: "Shape" }).click();
  const ribbons = page.getByRole("slider", { name: "Fold in" });
  const undo = page.getByRole("button", { name: "Undo shuffle" });
  await expect(undo).toBeDisabled();
  const before = page.url();
  const start = await ribbons.inputValue();
  await page.getByRole("button", { name: "Shuffle", exact: true }).click();
  await expect.poll(() => page.url()).not.toBe(before);
  expect(page.url()).toContain("look=silk");
  await undo.click();
  await expect(ribbons).toHaveValue(start);
  await expect(undo).toBeDisabled();
});

test("orb: reduced motion holds one still picture for each state", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "orb", "?state=listening");
  const still = await orb(page).screenshot();
  await page.waitForTimeout(500);
  expect((await orb(page).screenshot()).equals(still)).toBe(true);
  await page.getByRole("group", { name: "State" }).getByRole("button", { name: "Speaking" }).click();
  await expect.poll(async () => (await orb(page).screenshot()).equals(still)).toBe(false);
});

test("orb: without WebGL a plain ball still says what is happening", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await open(page, "orb", "?state=thinking");
  await expect(orb(page)).toHaveAttribute("data-plain", "true");
  await expect(orb(page)).toHaveAccessibleName("Assistant thinking");
});

test("orb: comes back after the browser takes the graphics card away", async ({ page }) => {
  await open(page, "orb", "?state=speaking");
  await orb(page).evaluate(async (el) => {
    const card = (el as HTMLCanvasElement).getContext("webgl")!.getExtension("WEBGL_lose_context")!;
    card.loseContext();
    await new Promise((r) => setTimeout(r, 200));
    card.restoreContext();
  });
  await expect.poll(async () => (await orb(page).screenshot()).length).toBeGreaterThan(8000);
});

test("orb: the microphone starts listening, and a blocked one says so", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { block: boolean; tracks: MediaStreamTrack[] };
    w.tracks = [];
    navigator.mediaDevices.getUserMedia = async () => {
      if (w.block) throw new DOMException("no", "NotAllowedError");
      const audio = new AudioContext();
      const out = audio.createMediaStreamDestination();
      w.tracks.push(...out.stream.getTracks());
      return out.stream;
    };
  });
  await open(page, "orb", "?state=thinking");
  const press = page.getByRole("button", { name: "Use my microphone" });
  await press.click();
  await expect(orb(page)).toHaveAccessibleName("Assistant listening");
  await page.getByRole("button", { name: "Stop microphone" }).click();
  await expect(orb(page)).toHaveAccessibleName("Assistant thinking");
  expect(await page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.every((t) => t.readyState === "ended"))).toBe(true);
  await page.evaluate(() => ((window as unknown as { block: boolean }).block = true));
  await press.click();
  await expect(page.getByText(/Microphone blocked/)).toBeVisible();
});

test("orb: a new look fades in, so no frame is empty", async ({ page }) => {
  await open(page, "orb", "?state=listening");
  await page.getByRole("combobox", { name: "Look" }).selectOption("silk");
  for (let i = 0; i < 4; i++) expect((await orb(page).screenshot()).length).toBeGreaterThan(6000);
});

test("orb: the homepage tile plays the looks of Glow in turn, in one canvas", async ({ page }) => {
  await page.goto("/");
  const tile = page.locator("[data-tile=orb]");
  await tile.scrollIntoViewIfNeeded();
  for (const look of ["mesh", "threads", "silk", "curtain"]) await expect(tile.locator("[data-look]")).toHaveAttribute("data-look", look, { timeout: 8000 });
  await expect(tile.locator("canvas")).toHaveCount(1);
});

test("orb: the homepage tile holds one look under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/");
  await page.clock.runFor(12_000);
  await expect(page.locator("[data-tile=orb] [data-look]")).toHaveAttribute("data-look", "mesh");
});
