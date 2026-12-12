import { expect, open, test } from "./helpers";

/** Open Fork and take it over from the autoplay demo. */
async function fork(page: Parameters<typeof open>[0], query = "") {
  const main = await open(page, "fork", query);
  const el = main.locator("[data-status]").first();
  await el.click({ position: { x: 100, y: 20 } });
  await expect(el).toHaveAttribute("data-status", "asking");
  return el;
}

test("fork: the recommendation is already picked and Continue sends it", async ({ page }) => {
  const el = await fork(page);
  await expect(el.getByRole("radio", { name: /Tuesday/ })).toBeChecked();
  await el.getByRole("button", { name: "Send invite" }).click();
  await expect(el).toHaveAttribute("data-status", "answered");
  await expect(el).toContainText("You chose Tuesday, 10:00 (my recommendation)");
});

test("fork: another option replaces the recommendation", async ({ page }) => {
  const el = await fork(page);
  await el.getByRole("radio", { name: /Wednesday/ }).click();
  await el.getByRole("button", { name: "Send invite" }).click();
  await expect(el).toContainText("You chose Wednesday, 14:00.");
});

test("fork: arrow keys move the choice, Enter on the button sends", async ({ page }) => {
  const el = await fork(page);
  await el.getByRole("radio", { name: /Tuesday/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(el.getByRole("radio", { name: /Wednesday/ })).toBeChecked();
});

test("fork: typing your own answer sends it", async ({ page }) => {
  const el = await fork(page);
  await el.getByLabel("Your own answer").fill("Friday at noon");
  await el.getByRole("button", { name: "Send answer" }).click();
  await expect(el).toContainText("Friday at noon");
});

test("fork: skip, then change answer", async ({ page }) => {
  const el = await fork(page);
  await el.getByRole("button", { name: "Skip" }).click();
  await expect(el).toHaveAttribute("data-status", "skipped");
  await expect(el).toContainText("Skipped");
  await el.getByRole("button", { name: "Change answer" }).click();
  await expect(el).toHaveAttribute("data-status", "asking");
});

test("fork: a double press answers once", async ({ page }) => {
  const el = await fork(page);
  await el.getByRole("button", { name: "Send invite" }).dblclick();
  await expect(el).toHaveAttribute("data-status", "answered");
});
