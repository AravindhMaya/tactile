import { expect, open, test } from "./helpers";

const QUICK = "?speed=250";
const block = (main: Awaited<ReturnType<typeof open>>) => main.locator("section[data-phase]").first();

test("intake: reads, sets one aside, answers, then asks for it", async ({ page }) => {
  const main = await open(page, "intake", QUICK);
  const intake = block(main);
  await expect(intake).toHaveAttribute("data-phase", "reading");
  await expect(intake.getByText(/1 set aside/).first()).toBeVisible({ timeout: 15_000 });
  await expect(intake.getByRole("button", { name: /Replace/ })).toHaveCount(0);
  await expect(intake).toHaveAttribute("data-phase", "asking", { timeout: 15_000 });
  await expect(intake.getByRole("status")).toHaveText("Read 23 of 24 pages. 1 needs you: Kestrel delivery note, Page 15 is blurred");
  // The row only arrives once the sentence it belongs to is complete.
  await expect(intake.getByText("Kestrel is on hold, because I can’t read its delivery note.")).toBeVisible();
});

test("intake: the row never shows before the answer has been written", async ({ page }) => {
  const main = await open(page, "intake", QUICK);
  const early = await block(main).evaluate(
    (el) =>
      new Promise<boolean>((resolve) => {
        const check = () => {
          const asking = el.getAttribute("data-phase") === "asking";
          if (asking) return resolve(!el.textContent?.includes("delivery note."));
          requestAnimationFrame(check);
        };
        check();
      }),
  );
  expect(early).toBe(false);
});

test("intake: look at the bad page, replace it, and the answer is completed", async ({ page }) => {
  const main = await open(page, "intake", QUICK);
  const intake = block(main);
  await expect(intake).toHaveAttribute("data-phase", "asking", { timeout: 20_000 });
  const look = intake.getByRole("button", { name: "Look at Kestrel delivery note" });
  await look.click();
  await expect(look).toHaveAttribute("aria-expanded", "true");
  await expect(intake.getByRole("img", { name: /Kestrel delivery note: Page 15/ })).toBeVisible();
  await intake.getByRole("button", { name: /Replace/ }).click();
  await expect(intake.getByText("Reading page 15 again").first()).toBeVisible();
  // The pressed button folds away, so focus moves to the status and is not lost.
  await expect(intake.getByRole("status")).toBeFocused();
  await expect(intake.getByRole("status")).toHaveText("Read all 24 pages");
  await expect(intake.getByText(/Only 36 of the 40 chairs arrived/)).toBeVisible();
  await expect(intake.getByRole("button", { name: /Replace/ })).toHaveCount(0);
  // Every copy that flew across has been cleared away.
  await expect(intake.locator(":scope > [data-sheet]")).toHaveCount(0);
});

test("intake: works from the keyboard alone", async ({ page }) => {
  const main = await open(page, "intake", QUICK);
  const intake = block(main);
  await expect(intake).toHaveAttribute("data-phase", "asking", { timeout: 20_000 });
  await intake.getByRole("button", { name: "Look at Kestrel delivery note" }).focus();
  await page.keyboard.press("Tab");
  await expect(intake.getByRole("button", { name: /Leave out/ })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(intake.getByRole("button", { name: /Replace/ })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(intake.getByRole("status")).toHaveText("Read all 24 pages", { timeout: 10_000 });
});

test("intake: images or icons, and icons only where there are no pictures", async ({ page }) => {
  const main = await open(page, "intake", QUICK);
  await expect(block(main).locator("[data-slot] img").first()).toBeAttached();
  await page.getByRole("group", { name: "Sheets" }).getByRole("button", { name: "Icons" }).click();
  await expect(block(main).locator("[data-slot] img")).toHaveCount(0);
  await expect(block(main).locator("[data-slot] svg").first()).toBeAttached();
  await page.getByRole("group", { name: "Reading" }).getByRole("button", { name: "Calls" }).click();
  await expect(page.getByRole("group", { name: "Sheets" })).toHaveCount(0);
  await expect(block(main).getByRole("status")).toHaveText(/^Listening to 24 calls/);
});

test("intake: with no problem there is nothing to press", async ({ page }) => {
  const main = await open(page, "intake", `${QUICK}&problem=none`);
  await expect(block(main).getByRole("status")).toHaveText("Read all 24 pages", { timeout: 20_000 });
  await expect(block(main).locator("[data-need]")).toHaveCount(0);
});

test("intake: a fix that fails says so and can be tried again", async ({ page }) => {
  await page.goto("/stress#intake-fail");
  await page.getByRole("button", { name: /Replace/ }).click();
  await expect(page.getByText("That didn’t work. Try again.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Replace/ })).toBeEnabled();
});

test("intake: with reduced motion nothing flies and the tile holds still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const tile = page.locator("[data-tile=intake] section[data-phase]");
  await expect(tile).toHaveAttribute("data-phase", "asking");
  await page.waitForTimeout(3500);
  await expect(tile).toHaveAttribute("data-phase", "asking");
});

test("intake: × ends the reading, nothing is answered, and it can start again", async ({ page }) => {
  const main = await open(page, "intake", "?speed=50");
  const intake = block(main);
  await intake.getByRole("button", { name: "Close and end this" }).click();
  await expect(intake).toHaveAttribute("data-phase", "closed");
  await expect(intake.getByRole("status")).toHaveText("Closed. Nothing was used.");
  await expect(intake.getByRole("status")).toBeFocused();
  await page.waitForTimeout(1500);
  await expect(intake).toHaveAttribute("data-phase", "closed");
  await expect(intake.getByText(/invoices/)).toHaveCount(0);
  await intake.getByRole("button", { name: "Start again" }).click();
  await expect(intake).toHaveAttribute("data-phase", "reading");
  await expect(intake.getByRole("button", { name: "Close and end this" })).toBeVisible();
});

test("intake: × after something was set aside, and the second read is a first read", async ({ page }) => {
  const main = await open(page, "intake", QUICK);
  const intake = block(main);
  await expect(intake.getByText(/1 set aside/).first()).toBeVisible({ timeout: 15_000 });
  await intake.getByRole("button", { name: "Close and end this" }).click();
  await intake.getByRole("button", { name: "Start again" }).click();
  await expect(intake).toHaveAttribute("data-phase", "reading");
  await expect(intake).toHaveAttribute("data-phase", "asking", { timeout: 20_000 });
  await expect(intake.getByRole("button", { name: /Replace/ })).toBeVisible();
});

test("intake: the × can be turned off", async ({ page }) => {
  const main = await open(page, "intake", "?closable=off");
  await expect(block(main)).toHaveAttribute("data-phase", "reading");
  await expect(block(main).getByRole("button", { name: "Close and end this" })).toHaveCount(0);
});

test("intake: leave one out, then undo", async ({ page }) => {
  const main = await open(page, "intake", QUICK);
  const intake = block(main);
  await expect(intake).toHaveAttribute("data-phase", "asking", { timeout: 20_000 });
  await intake.getByRole("button", { name: /Leave out/ }).click();
  await expect(intake.getByText("Read 23 of 24 pages · 1 left out").first()).toBeVisible();
  await expect(intake.getByText(/Kestrel is on hold/)).toBeVisible();
  await expect(intake.getByRole("button", { name: /Replace/ })).toHaveCount(0);
  await expect(intake.getByRole("status")).toBeFocused();
  await intake.getByRole("button", { name: /Undo/ }).click();
  await expect(intake.getByRole("button", { name: /Replace/ })).toBeVisible();
});

test("intake: six problems are one row, handled one by one or all together", async ({ page }) => {
  const main = await open(page, "intake", `${QUICK}&problem=many`);
  const intake = block(main);
  await expect(intake).toHaveAttribute("data-phase", "asking", { timeout: 30_000 });
  await expect(intake.getByText("6 pages need you")).toBeVisible();
  await expect(intake.getByText("3 of the 8 invoices are ready to pay, $18,080.")).toBeVisible();
  await expect(intake.getByRole("button", { name: /^Replace/ })).toHaveCount(1);
  await intake.getByRole("button", { name: "See the 6 pages" }).click();
  await intake.getByRole("button", { name: "Leave out Alder Print delivery note" }).click();
  await expect(intake.getByText("5 pages need you")).toBeVisible();
  // Focus goes to the next thing in the card, not back to the top of the page.
  await expect(intake.locator("[data-need] :focus")).toHaveCount(1);
  await intake.getByRole("button", { name: "Replace Orrin Clean invoice" }).click();
  await expect(intake.getByText("4 of the 8 invoices are ready to pay, $22,680.")).toBeVisible({ timeout: 10_000 });
  await intake.getByRole("button", { name: "Replace all" }).click();
  await expect(intake.getByText("Read 23 of 24 pages · 1 left out").first()).toBeVisible({ timeout: 10_000 });
  await expect(intake.getByText("7 of the 8 invoices are ready to pay, $34,770.")).toBeVisible({ timeout: 10_000 });
  await intake.getByRole("button", { name: /Undo/ }).click();
  await intake.getByRole("button", { name: /Replace Alder Print/ }).click();
  await expect(intake.getByRole("status")).toHaveText("Read all 24 pages", { timeout: 10_000 });
  await expect(intake.locator(":scope > [data-sheet]")).toHaveCount(0);
});

for (const font of ["", "Verdana, 'DejaVu Sans'"]) test(`intake: the wall tile stays the same height, and its content stays in the middle ${font && "with a wide font"}`, async ({ page }) => {
  await page.goto("/");
  if (font) await page.addStyleTag({ content: `* { font-family: ${font}, sans-serif !important; letter-spacing: 0.4px }` });
  const tile = page.locator("[data-tile=intake]");
  await tile.scrollIntoViewIfNeeded();
  const section = tile.locator("section[data-phase]");
  const measure = async () => {
    const [outer, inner] = [await section.locator("xpath=../..").boundingBox(), await section.boundingBox()];
    return { height: (await tile.boundingBox())!.height, off: Math.abs(outer!.y + outer!.height / 2 - (inner!.y + inner!.height / 2)) };
  };
  const reading = await measure();
  expect(reading.off).toBeLessThan(3);
  await expect(section).toHaveAttribute("data-phase", "asking", { timeout: 15_000 });
  await page.waitForTimeout(1200);
  const asking = await measure();
  expect(asking.off).toBeLessThan(3);
  expect(asking.height).toBe(reading.height);
  const [card, inner] = [await tile.boundingBox(), await section.boundingBox()];
  expect(inner!.y).toBeGreaterThanOrEqual(card!.y);
  expect(inner!.y + inner!.height).toBeLessThanOrEqual(card!.y + card!.height);
});
