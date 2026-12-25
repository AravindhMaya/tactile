import { expect, open, test } from "./helpers";

test("handoff: a helper asks, then everyone finishes and can run again", async ({ page }) => {
  test.setTimeout(60_000);
  const main = await open(page, "handoff");
  await expect(main.getByRole("list", { name: "Helpers" }).getByRole("listitem")).toHaveCount(3);
  await main.getByRole("button", { name: /Engineer.*Needs you/ }).click({ timeout: 20_000 });
  await main.getByRole("button", { name: "Stripe" }).click();
  await expect(main.getByRole("button", { name: "Adyen" })).toHaveCount(0);
  await expect(main.getByText("3 helpers done")).toBeVisible({ timeout: 30_000 });
  await main.getByRole("button", { name: "Run again" }).click();
  await expect(main.getByText("Waiting on 3 helpers")).toBeVisible();
});

test("handoff: a phone stacks the helpers", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const main = await open(page, "handoff");
  await expect(main.locator("[data-layout]")).toHaveAttribute("data-layout", "stacked");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
