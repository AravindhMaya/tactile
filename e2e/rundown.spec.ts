import { expect, open, test } from "./helpers";

test("rundown: preview an undo, undo it, keep one, ask about one, then start again", async ({ page }) => {
  const main = await open(page, "rundown");
  const card = main.getByRole("region", { name: "Fixed the login timeout" });
  const session = card.getByRole("button", { name: /Made sessions last longer/ });
  await expect(session).toHaveAttribute("aria-expanded", "true", { timeout: 10_000 });
  await expect(card.getByRole("status")).toHaveText("14 changes, 3 to review");

  // Resting on Undo previews it without doing it.
  const undo = card.getByRole("button", { name: "Undo with 2 tests" });
  await undo.hover();
  await expect(card.locator('[data-diff="lean"]')).toHaveCount(1);
  await expect(card.getByText("2 of these will be undone too")).toBeVisible();
  await expect(card.getByRole("status")).toHaveText("14 changes, 3 to review");
  await undo.click();
  await expect(card.getByRole("status")).toHaveText("14 changes, 2 to review, 1 undone");
  await expect(card.getByRole("button", { name: "Redo" })).toBeVisible();

  // Next, then Keep, each open the following row and take focus along.
  await card.getByRole("button", { name: "Next" }).click();
  const helper = card.getByRole("button", { name: /Deleted an old login helper/ });
  await expect(helper).toHaveAttribute("aria-expanded", "true");
  await expect(helper).toBeFocused();
  await card.getByRole("button", { name: "Keep" }).click();
  const column = card.getByRole("button", { name: /Dropped a database column/ });
  await expect(column).toBeFocused();

  // What can't be undone never offers it.
  await expect(card.getByRole("button", { name: /^Undo/ })).toHaveCount(0);
  await card.getByRole("button", { name: "Ask for a fix" }).click();
  await expect(card.getByRole("status")).toHaveText("14 changes, all reviewed, 1 undone");
  await main.getByRole("button", { name: "Start again" }).click();
  await expect(card.getByRole("status")).toHaveText("14 changes, 3 to review");
});

test("rundown: the keyboard gets the same preview", async ({ page }) => {
  const main = await open(page, "rundown", "?intro=off");
  await main.getByRole("button", { name: /Made sessions last longer/ }).focus();
  await page.keyboard.press("Tab");
  await expect(main.getByRole("button", { name: "Keep" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(main.locator('[data-diff="lean"]')).toHaveCount(1);
});

test("rundown: a failed undo says so and changes nothing", async ({ page }) => {
  await page.goto("/stress#rundown-fail");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "That didn’t work" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
  await expect(page.getByText("1 change, 1 to review")).toBeAttached();
});

test("rundown: fits a phone, with 44px buttons", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const main = await open(page, "rundown", "?intro=off");
  const undo = main.getByRole("button", { name: "Undo with 2 tests" });
  expect((await undo.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  // Touch has no hover preview, so the words must not be cut short.
  expect(await undo.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
