import { expect, open, test } from "./helpers";

test("handoff: answer, retry, finish and fold up", async ({ page }) => {
  test.setTimeout(60_000);
  const main = await open(page, "handoff");
  // The question and the failure open by themselves.
  await main.getByRole("button", { name: "Stripe" }).click({ timeout: 15_000 });
  await main.getByRole("button", { name: "Retry" }).click({ timeout: 15_000 });
  await expect(main.getByRole("button", { name: "Show helpers" })).toBeVisible({ timeout: 20_000 });
  await expect(main.getByRole("list", { name: "Results" })).toContainText("Engineer: 2-week plan");
  await main.getByRole("button", { name: "Show helpers" }).click();
  await expect(main.getByRole("list", { name: "Helpers" })).toBeVisible();
});

test("handoff: redirect one helper and stop another", async ({ page }) => {
  const main = await open(page, "handoff");
  await main.getByRole("button", { name: /^Engineer/ }).click();
  await main.getByRole("textbox", { name: "Message Engineer" }).fill("web only");
  await main.getByRole("textbox", { name: "Message Engineer" }).press("Enter");
  await expect(main.getByRole("button", { name: /^Engineer/ })).toContainText("web only");
  await main.getByRole("button", { name: "Stop" }).click();
  await expect(main.getByRole("button", { name: /^Engineer/ })).toContainText("Stopped");
});

test("handoff: a fourth helper can be added, and a phone stacks them", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const main = await open(page, "handoff");
  await expect(main.locator("[data-layout]")).toHaveAttribute("data-layout", "stacked");
  await main.getByRole("button", { name: "+ Add" }).click();
  await main.getByRole("button", { name: "Designer", exact: true }).click();
  await main.getByRole("textbox", { name: "What should Designer do?" }).fill("Phone screens only");
  await main.getByRole("button", { name: "Add Designer" }).click();
  await expect(main.getByRole("button", { name: /^Designer/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
