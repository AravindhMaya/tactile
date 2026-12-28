import { expect, open, test } from "./helpers";

const card = (main: Awaited<ReturnType<typeof open>>) => main.getByRole("region", { name: /the login bug/ });

test("rundown: the run finishes, then the review takes its place", async ({ page }) => {
  const main = await open(page, "rundown");
  const block = card(main);
  await expect(block).toHaveAttribute("data-phase", "work");
  await expect(block.getByRole("button", { name: /Made sessions/ })).toHaveCount(0);
  await expect(block).toHaveAttribute("data-phase", "review", { timeout: 10_000 });
  await expect(block.getByRole("status")).toHaveText("14 changes, 3 to review");
  await expect(block.getByRole("button", { name: /Made sessions/ })).toHaveAttribute("aria-expanded", "true");
  await main.getByRole("button", { name: "Replay" }).click();
  await expect(block).toHaveAttribute("data-phase", "work");
});

test("rundown: the wall tile starts at the review, not the run", async ({ page }) => {
  await page.goto("/");
  const tile = page.locator('[data-variant="timeline"][data-phase]');
  await expect(tile).toHaveAttribute("data-phase", "review");
  await expect(tile).toContainText("3 to review");
  await expect(tile.locator('[data-status="undone"]')).toHaveCount(1, { timeout: 10_000 });
});

test("rundown timeline: preview an undo, undo it, keep one, ask about one", async ({ page }) => {
  const main = await open(page, "rundown", "?intro=off");
  const block = card(main);
  await expect(block).toHaveAttribute("data-phase", "review");

  // Resting on Undo previews it without doing it.
  const undo = block.getByRole("button", { name: "Undo with 2 tests" });
  await undo.hover();
  await expect(block.locator('[data-diff="lean"]')).toHaveCount(1);
  await expect(block.getByText("2 would go too")).toBeVisible();
  await expect(block.getByRole("status")).toHaveText("14 changes, 3 to review");
  await undo.click();
  await expect(block.getByRole("status")).toHaveText("14 changes, 2 to review, 1 undone");
  await expect(block.getByRole("button", { name: "Redo" })).toBeVisible();

  // Next, then Keep, each open the following change and take focus along.
  await block.getByRole("button", { name: "Next" }).click();
  const helper = block.getByRole("button", { name: /Deleted an old login helper/ });
  await expect(helper).toHaveAttribute("aria-expanded", "true");
  await expect(helper).toBeFocused();
  await block.getByRole("button", { name: "Keep" }).click();
  await expect(block.getByRole("button", { name: /Dropped a database column/ })).toBeFocused();

  // What can't be undone never offers it.
  await expect(block.getByRole("button", { name: /^Undo/ })).toHaveCount(0);
  await block.getByRole("button", { name: "Ask for a fix" }).click();
  await expect(block.getByRole("status")).toHaveText("14 changes, all reviewed, 1 undone");
});

test("rundown ticker: starts with the riskiest, fills as you decide, and lists them all", async ({ page }) => {
  const main = await open(page, "rundown", "?intro=off");
  await main.getByRole("group", { name: "Style" }).getByRole("button", { name: "Ticker" }).click();
  const block = card(main);
  const pill = block.getByRole("button", { name: /all changes/ });
  await expect(pill).toHaveAccessibleName(/Dropped a database column/);
  await block.getByRole("button", { name: "Keep" }).click();
  await expect(pill).toHaveAccessibleName(/Made sessions last longer/);
  await expect(pill).toBeFocused();
  await expect(block.locator('[data-filled="true"]')).toHaveCount(1);

  await pill.click();
  const list = block.getByRole("list", { name: "Changes" });
  await expect(list.getByRole("button")).toHaveCount(4);
  await list.getByRole("button", { name: /routine changes/ }).click();
  await expect(list.getByText("8 files formatted")).toBeVisible();
  await list.getByRole("button", { name: /Deleted an old login helper/ }).click();
  await expect(pill).toHaveAccessibleName(/Deleted an old login helper/);
  await block.getByRole("button", { name: "Undo", exact: true }).click();
  await block.getByRole("button", { name: "Next" }).click();
  await block.getByRole("button", { name: "Keep" }).click();
  await expect(pill).toHaveAccessibleName(/All reviewed/);
  await expect(block.getByRole("status")).toHaveText("14 changes, all reviewed, 1 undone");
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

for (const style of ["Timeline", "Ticker"])
  test(`rundown ${style.toLowerCase()}: fits a phone, with 44px buttons and no cut words`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    const main = await open(page, "rundown", "?intro=off");
    await main.getByRole("group", { name: "Style" }).getByRole("button", { name: style }).click();
    if (style === "Ticker") await expect(main.getByRole("button", { name: /^Dropped a database column.*all changes/ })).toBeVisible();
    // The words you decide on are never shortened.
    expect(await main.locator("[data-variant] *").evaluateAll((all) => all.filter((el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && getComputedStyle(el).textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent))).toEqual([]);
    if (style === "Ticker") await main.getByRole("button", { name: "Keep" }).click();
    const undo = main.getByRole("button", { name: "Undo with 2 tests" });
    await expect(undo).toBeVisible();
    expect((await undo.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(await undo.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
