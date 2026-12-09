import { expect, open, test } from "./helpers";

test("answer: hover shows the passage, Escape closes", async ({ page }) => {
  const main = await open(page, "answer", "?mode=ready");
  const pill = main.getByRole("button", { name: "Source: Orders +1" });
  await pill.hover();
  const card = main.getByRole("dialog", { name: "Source details" });
  await expect(card).toContainText("Order 4821: refund record");
  await expect(card.locator("mark")).toHaveText("issued on Dec 3");
  await expect(card).toContainText("1 of 2");
  await pill.click();
  await page.mouse.move(0, 0);
  await expect(card).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(card).toBeHidden();
  await expect(pill).toBeFocused();
});

test("answer: a sentence with two sources has a pager", async ({ page }) => {
  const main = await open(page, "answer", "?mode=ready");
  await main.getByRole("button", { name: "Source: Help +1" }).click();
  const card = main.getByRole("dialog", { name: "Source details" });
  await expect(card).toContainText("1 of 2");
  await card.getByRole("button", { name: "Next source" }).click();
  await expect(card).toContainText("How banks post refunds");
  await expect(card).toContainText("2 of 2");
});

test("answer: calculated claims and guesses have their own pills", async ({ page }) => {
  const main = await open(page, "answer", "?mode=ready");
  await main.getByRole("button", { name: "Calculated" }).click();
  await expect(main.getByRole("dialog", { name: "How this was calculated" })).toContainText("Dec 3 plus 5 business days");
  await main.getByRole("button", { name: "No source" }).click();
  await expect(main.getByRole("dialog", { name: "Statements without a source" })).toContainText("general knowledge");
});

test("answer: the summary opens your apps, the web and what was worked out", async ({ page }) => {
  const main = await open(page, "answer", "?mode=ready");
  const sum = main.getByRole("button", { name: /5 sources · 1 guess · checked 2h ago/ });
  await expect(sum).toHaveAttribute("aria-expanded", "false");
  await sum.click();
  await expect(sum).toHaveAttribute("aria-expanded", "true");
  const detail = main.locator(".an-detail");
  await expect(detail.getByText("Your connected apps")).toBeVisible();
  await expect(detail.getByText("Read order 4821")).toBeVisible();
  await expect(detail.getByText("Card issuer is not connected")).toBeVisible();
  await expect(detail.getByText("The web")).toBeVisible();
  await expect(detail.getByText("Dec 3 plus 5 business days is Dec 8.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sum).toHaveAttribute("aria-expanded", "false");
});

test("answer: connecting a missing app and setting a reminder", async ({ page }) => {
  const main = await open(page, "answer", "?mode=ready");
  await main.getByRole("button", { name: /5 sources/ }).click();
  await main.getByRole("button", { name: "Connect" }).click();
  const detail = main.locator(".an-detail");
  await expect(detail.getByText("Card issuer is not connected")).toHaveCount(0);
  await expect(detail.getByText("Connected, not read yet")).toBeVisible();
  await main.getByRole("button", { name: "Remind me Dec 9" }).click();
  await expect(main.getByRole("button", { name: "Reminder set" })).toBeVisible();
});

test("answer: a ready answer never animates, a streamed one settles its last words", async ({ page }) => {
  const ready = await open(page, "answer", "?mode=ready");
  await expect(ready.getByRole("button", { name: "Source: Orders +1" })).toBeVisible();
  await expect(ready.locator(".an-w")).toHaveCount(0);
  const live = await open(page, "answer", "?mode=stream");
  await expect(live.locator(".an-w").first()).toBeAttached({ timeout: 10_000 });
  await expect(live.getByRole("button", { name: /sources/ })).toHaveCount(0);
});

test("answer: stop ends the stream", async ({ page }) => {
  const main = await open(page, "answer", "?mode=stream");
  await main.getByRole("button", { name: "Stop" }).click();
  await expect(main.getByText("Stopped").first()).toBeVisible();
});

test("answer: on a phone the details rise from the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const main = await open(page, "answer", "?mode=ready");
  await main.getByRole("button", { name: "Source: Orders +1" }).click();
  const sheet = page.getByRole("dialog", { name: "Source details" });
  await expect(sheet).toHaveAttribute("data-sheet", "true");
  const box = await sheet.boundingBox();
  expect(box!.y + box!.height).toBeGreaterThan(730);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
});

test("answer: on a phone the summary opens a sheet and pills show icons only", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const main = await open(page, "answer", "?mode=ready");
  await expect(main.locator(".an-pill-name").first()).toBeHidden();
  await main.getByRole("button", { name: /5 sources/ }).click();
  const sheet = page.getByRole("dialog", { name: "Sources and apps" });
  await expect(sheet).toContainText("Your connected apps");
  await sheet.getByRole("button", { name: "Close" }).click();
  await expect(sheet).toBeHidden();
});

test("answer: reduced motion shows words without fading", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const main = await open(page, "answer", "?mode=stream");
  const word = main.locator(".an-w").first();
  await expect(word).toBeAttached({ timeout: 10_000 });
  expect(await word.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
});

test("answer: paragraph pills cover every source in the paragraph", async ({ page }) => {
  const main = await open(page, "answer", "?mode=ready&pills=paragraph");
  await expect(main.getByRole("button", { name: "Source: Orders +3" })).toBeVisible();
  await expect(main.getByRole("button", { name: "Source: Help +1" })).toHaveCount(0);
  await main.getByRole("button", { name: "Source: Orders +3" }).click();
  await expect(main.getByRole("dialog", { name: "Source details" })).toContainText("1 of 4");
});
