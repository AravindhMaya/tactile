import type { Page } from "@playwright/test";
import { expect, open, test } from "./helpers";

const orb = (page: Page) => page.getByRole("region", { name: "Orb preview" }).getByRole("img", { name: /^Assistant/ });

for (const look of ["mesh", "threads", "silk", "curtain", "swarm"]) {
  test(`orb: ${look} paints a picture and moves`, async ({ page }) => {
    await open(page, "orb", `?look=${look}&state=speaking`);
    await expect(orb(page)).toHaveAttribute("data-state", "speaking");
    // A blank square squeezes to almost nothing. A drawn one doesn't.
    const first = await orb(page).screenshot();
    expect(first.length).toBeGreaterThan(8000);
    await page.waitForTimeout(400);
    expect((await orb(page).screenshot()).equals(first)).toBe(false);
  });
}

test("orb: stays round at every size, also the size a new canvas starts with", async ({ page }) => {
  for (const size of [48, 300, 420]) {
    await open(page, "orb", `?size=${size}`);
    await expect.poll(() => orb(page).evaluate((el) => (el as HTMLCanvasElement).width - (el as HTMLCanvasElement).height)).toBe(0);
  }
});

test("orb: the state switch drives it, and the controls follow the look", async ({ page }) => {
  await open(page, "orb");
  await page.getByRole("group", { name: "State" }).getByRole("button", { name: "Thinking" }).click();
  await expect(orb(page)).toHaveAccessibleName("Assistant thinking");
  await expect(page.getByRole("slider", { name: "Fold depth" })).toBeVisible();
  await page.getByRole("group", { name: "Look" }).getByRole("button", { name: "Swarm" }).click();
  await expect(page.getByRole("slider", { name: "Fold depth" })).toHaveCount(0);
  await expect(page.getByRole("slider", { name: "Rings" })).toBeVisible();
});

test("orb: shuffle changes the settings and can be taken back", async ({ page }) => {
  await open(page, "orb", "?look=silk");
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
