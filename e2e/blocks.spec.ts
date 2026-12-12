import { expect, open, test } from "./helpers";

test("tick: start, pause, reset", async ({ page }) => {
  const main = await open(page, "tick");
  await main.getByRole("button", { name: "Start" }).click();
  await expect(main.getByRole("button", { name: "Pause" })).toBeVisible();
  await main.getByRole("button", { name: "Pause" }).click();
  await main.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(main.getByRole("button", { name: "Start" })).toBeVisible();
});

test("time killer: typing closes the game and sending clears the box", async ({ page }) => {
  const main = await open(page, "time-killer");
  const reply = main.getByRole("textbox", { name: /Reply/ });
  await expect(main.getByRole("button", { name: "Close game" })).toBeVisible({ timeout: 10_000 });
  await reply.fill("hello");
  await expect(main.getByRole("button", { name: "Close game" })).toBeHidden();
  await main.getByRole("button", { name: "Send" }).click();
  await expect(reply).toHaveValue("");
});

test("ai running status: collapses and expands", async ({ page }) => {
  const main = await open(page, "ai-running-status");
  const toggle = main.getByRole("button", { name: /(Collapse|Expand) steps/ }).first();
  const before = await toggle.getAttribute("aria-label");
  await toggle.click();
  await expect(toggle).not.toHaveAttribute("aria-label", before!);
});

test("rewind: arrow keys move back, undo returns, a message branches", async ({ page }) => {
  const main = await open(page, "rewind");
  const show = main.getByRole("button", { name: "Show history" });
  if (await show.isVisible()) await show.click();
  const slider = main.getByRole("slider", { name: "Rewind conversation" });
  const end = Number(await slider.getAttribute("aria-valuemax"));
  await slider.focus();
  await slider.press("ArrowLeft");
  await expect(slider).toHaveAttribute("aria-valuenow", String(end - 1));
  await main.getByRole("button", { name: "Undo" }).click();
  await expect(slider).toHaveAttribute("aria-valuenow", String(end));
  await slider.press("Home");
  await main.getByRole("textbox", { name: "Message" }).fill("Try another way");
  await main.getByRole("button", { name: "Send" }).click();
  await expect(main.getByRole("log")).toContainText("Try another way");
  await expect(slider).toHaveAttribute("aria-valuemax", "3");
});

test("agent glyph: shows a status", async ({ page }) => {
  const main = await open(page, "agent-glyph");
  await expect(main.getByRole("status").first()).not.toBeEmpty();
});

test("icon morph: holding an icon presses its button", async ({ page }) => {
  const main = await open(page, "icon-morph");
  const second = main.getByRole("group", { name: "Icon", exact: true }).getByRole("button").nth(2);
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
});

test("lookup: select words and ask about them", async ({ page }) => {
  const main = await open(page, "lookup");
  const answer = main.locator("[data-message-id] p").first();
  await answer.focus();
  await answer.press("Enter");
  await main.getByRole("button", { name: /Ask about/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("voice edge: voice can be started and ended", async ({ page }) => {
  const main = await open(page, "voice-edge");
  const hold = main.getByRole("group", { name: "State" }).getByRole("button").nth(2);
  await hold.click();
  await expect(hold).toHaveAttribute("aria-pressed", "true");
});

test("status reel: arrow keys turn the dial", async ({ page }) => {
  const main = await open(page, "status-reel");
  const dial = main.getByRole("slider", { name: "Agent state" });
  await expect(dial).toHaveAttribute("aria-valuetext", "Working");
  await dial.focus();
  await dial.press("ArrowDown");
  await expect(dial).toHaveAttribute("aria-valuetext", "Responding");
  await dial.press("End");
  await expect(dial).toHaveAttribute("aria-valuetext", "Stopped");
});

test("loader: appears after a slow reply, never for a quick one", async ({ page }) => {
  const main = await open(page, "loader");
  const loader = main.getByRole("status", { name: "Loading" });
  await expect(loader).toBeVisible({ timeout: 3000 });
  await page.getByText("Motion", { exact: true }).click();
  await page.getByRole("button", { name: "Quick" }).click();
  await expect(main.getByText("Reply under 200 ms")).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(loader).toHaveCount(0, { timeout: 3000 });
});
