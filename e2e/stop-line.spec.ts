import { expect, open, test } from "./helpers";

const QUICK = "?speed=250";
type Main = Awaited<ReturnType<typeof open>>;
const plan = (main: Main) => main.locator("section[data-phase]").first();
const line = (main: Main) => plan(main).getByRole("slider");

test("stop line: stops by itself before the emails, and sends only what was kept", async ({ page }) => {
  const main = await open(page, "stop-line", QUICK);
  await expect(line(main)).toHaveAttribute("aria-valuetext", "You check the drafts");
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting", { timeout: 15_000 });
  await expect(plan(main).getByRole("status")).toHaveText("Stopped. You check the drafts. 3 of 14 look unusual.");
  // It really holds: nothing is sent while it waits.
  await page.waitForTimeout(1500);
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting");
  await plan(main).getByRole("button", { name: "Leave out Harlow & Co" }).click();
  await plan(main).getByRole("button", { name: "Send 13" }).click();
  await expect(line(main)).toBeFocused();
  await expect(plan(main)).toHaveAttribute("data-phase", "done", { timeout: 15_000 });
  await expect(main.getByText("Sent 13 reminders for $41,810. Left out Harlow & Co.").first()).toBeVisible();
});

test("stop line: drag it up to check sooner, and it stops there first", async ({ page }) => {
  const main = await open(page, "stop-line", "?speed=50");
  const box = (await line(main).boundingBox())!;
  const x = box.x + box.width / 2;
  await page.mouse.move(x, box.y + 22);
  await page.mouse.down();
  await page.mouse.move(x, box.y - 40, { steps: 5 });
  await page.mouse.move(x, box.y - 58, { steps: 3 });
  await expect(line(main)).toHaveAttribute("aria-valuetext", "You check the invoices");
  await page.mouse.up();
  await expect(line(main)).toHaveAttribute("aria-valuetext", "You check the invoices");
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting", { timeout: 15_000 });
  await plan(main).getByRole("button", { name: "Continue with 14" }).click();
  await expect(line(main)).toHaveAttribute("aria-valuetext", "You check the drafts");
});

test("stop line: tap the line and pick a place, without dragging", async ({ page }) => {
  const main = await open(page, "stop-line", "?speed=50");
  await line(main).click();
  await plan(main).getByRole("button", { name: "Runs to the end" }).click();
  await expect(line(main)).toHaveAttribute("aria-valuetext", "Runs to the end");
  await expect(plan(main).getByRole("button")).toHaveCount(0);
});

test("stop line: from the keyboard, and it can be pulled back before it sends", async ({ page }) => {
  const main = await open(page, "stop-line", QUICK);
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting", { timeout: 15_000 });
  // Tapping lists the places it can go, in full view, and Escape puts them away.
  await line(main).click();
  const end = plan(main).getByRole("button", { name: "Runs to the end" });
  await expect(end).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(end).toHaveCount(0);
  await line(main).focus();
  await page.keyboard.press("ArrowDown");
  await expect(line(main)).toHaveAttribute("aria-valuetext", "Runs to the end");
  await page.keyboard.press("ArrowUp");
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting");
  await page.waitForTimeout(1200);
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting");
});

test("stop line: with everything left out there is nothing to send", async ({ page }) => {
  const main = await open(page, "stop-line", `${QUICK}&job=visits&list=all`);
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting", { timeout: 15_000 });
  const leave = plan(main).getByRole("button", { name: /^Leave out/ });
  for (let left = await leave.count(); left > 0; left -= 1) await leave.first().click();
  await expect(plan(main).getByRole("button", { name: "Nothing left" })).toBeDisabled();
  await line(main).focus();
  await page.keyboard.press("End");
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting");
});

test("stop line: with reduced motion the tile holds at the check", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const tile = page.locator("[data-tile=stop-line] section[data-phase]");
  await tile.scrollIntoViewIfNeeded();
  await expect(tile).toHaveAttribute("data-phase", "waiting", { timeout: 10_000 });
  await page.waitForTimeout(5000);
  await expect(tile).toHaveAttribute("data-phase", "waiting");
});

test("stop line: on a narrow phone nothing is cut off", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const main = await open(page, "stop-line", QUICK);
  await expect(plan(main)).toHaveAttribute("data-phase", "waiting", { timeout: 15_000 });
  const card = (await plan(main).boundingBox())!;
  const send = (await plan(main).getByRole("button", { name: "Send 14" }).boundingBox())!;
  expect(send.x + send.width).toBeLessThanOrEqual(card.x + card.width);
});
