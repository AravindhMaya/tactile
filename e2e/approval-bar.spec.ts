import { expect, open, test } from "./helpers";

/** Open the bar and take it over from the autoplay demo. */
async function bar(page: Parameters<typeof open>[0], query = "") {
  const main = await open(page, "approval-bar", query);
  const el = main.locator("[data-status]").first();
  await el.click({ position: { x: 100, y: 20 } });
  await expect(el).toHaveAttribute("data-status", "pending");
  return el;
}

for (const [name, receipt] of [["Allow once", "Allowed once"], ["Always allow for this task", "Allowed for this task"]] as const) {
  test(`approval: ${name}`, async ({ page }) => {
    const el = await bar(page);
    await el.getByRole("button", { name }).click();
    await expect(el).toContainText(receipt);
  });
}

test("approval: a double press answers once", async ({ page }) => {
  const el = await bar(page);
  await el.getByRole("button", { name: "Allow once" }).dblclick();
  await expect(el).toContainText("Allowed once");
});

test("approval: deny", async ({ page }) => {
  const el = await bar(page);
  await el.getByRole("button", { name: "Deny" }).click();
  await expect(el).toHaveAttribute("data-status", "denied");
});

test("approval: high risk needs a full hold", async ({ page }) => {
  const el = await bar(page, "?risk=high");
  const hold = el.getByRole("button", { name: /Hold to pay/ });
  await hold.click();
  await expect(el).toHaveAttribute("data-status", "pending");
  await hold.hover();
  await page.mouse.down();
  await page.waitForTimeout(1500);
  await page.mouse.up();
  await expect(el).not.toHaveAttribute("data-status", "pending");
});

test("approval: menu style picks a scope with the keyboard", async ({ page }) => {
  const el = await bar(page, "?scopeStyle=menu");
  await el.getByRole("button", { name: "More ways to allow" }).press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(el.getByRole("button", { name: "Allow for task" })).toBeVisible();
});
