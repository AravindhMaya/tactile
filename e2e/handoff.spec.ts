import { expect, open, test } from "./helpers";

test("handoff: a helper asks, one fails, then everyone finishes and can run again", async ({ page }) => {
  test.setTimeout(60_000);
  const main = await open(page, "handoff");
  await expect(main.getByRole("list", { name: "Helpers" }).getByRole("listitem")).toHaveCount(3);
  await main.getByRole("button", { name: /Engineer.*Needs you/ }).click({ timeout: 20_000 });
  await main.getByRole("button", { name: "Stripe" }).click();
  await expect(main.getByRole("button", { name: "Adyen" })).toHaveCount(0);
  await main.getByRole("button", { name: /UX writer.*Failed/ }).click({ timeout: 20_000 });
  await expect(main.getByRole("region", { name: "UX writer failed" })).toContainText("style guide");
  await main.getByRole("button", { name: "Retry" }).click();
  await expect(main.getByText("3 helpers done")).toBeVisible({ timeout: 30_000 });
  const pm = main.getByRole("button", { name: /PM.*tap to read/ });
  await pm.click();
  await expect(main.getByRole("region", { name: "From PM" })).toBeVisible();
  await main.getByRole("button", { name: /PM.*tap to close/ }).click();
  await expect(main.getByRole("region", { name: "From PM" })).toHaveCount(0);
  // With a mouse, it also closes by itself once the pointer has been away.
  await pm.click();
  await page.mouse.move(2, 2);
  await expect(main.getByRole("region", { name: "From PM" })).toHaveCount(0, { timeout: 8_000 });
  await main.getByRole("button", { name: "Run again" }).click();
  await expect(main.getByText("Waiting on 3 helpers")).toBeVisible();
});

test("handoff: a phone stacks the helpers", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const main = await open(page, "handoff");
  await expect(main.locator("[data-layout]")).toHaveAttribute("data-layout", "stacked");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("handoff: more helpers can be added under the preview, and finished ones fold", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 360, height: 800 });
  const main = await open(page, "handoff");
  const rows = main.getByRole("list", { name: "Helpers" }).getByRole("listitem");
  await main.getByRole("group", { name: "Helpers" }).getByRole("button", { name: "7" }).click();
  await expect(rows).toHaveCount(7);
  await expect(main.getByRole("button", { name: /\d done.*tap to show/ })).toBeVisible({ timeout: 30_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
