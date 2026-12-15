import { expect, open, test } from "./helpers";

test("talk aloud: the speaker opens a player and closing folds it back", async ({ page }) => {
  const main = await open(page, "talk-aloud", "?sound=false");
  await main.getByRole("button", { name: "Read reply aloud" }).click();
  await expect(main.getByRole("button", { name: "Pause" })).toBeVisible();
  await expect(main.getByRole("button", { name: /^Speed / })).toBeVisible();
  await main.getByRole("button", { name: "Pause" }).click();
  await expect(main.getByRole("button", { name: "Resume" })).toBeVisible();
  await main.getByRole("button", { name: "Stop reading" }).click();
  await expect(main.getByRole("button", { name: "Read reply aloud" })).toBeVisible();
  // Closing hands focus back to the speaker, not the page.
  await expect(main.getByRole("button", { name: "Read reply aloud" })).toBeFocused();
});

test("talk aloud: the ring player pauses on tap", async ({ page }) => {
  const main = await open(page, "talk-aloud", "?sound=false&player=ring");
  await main.getByRole("button", { name: /^Read reply aloud/ }).click();
  await expect(main.getByRole("button", { name: /^Pause/ })).toBeVisible();
  await main.getByRole("button", { name: /^Pause/ }).click();
  await expect(main.getByRole("button", { name: /^Resume/ })).toBeVisible();
});

test("talk aloud: a voice reply speaks, can be talked over, and continues", async ({ page }) => {
  const main = await open(page, "talk-aloud", "?mode=live&sound=false");
  const reply = main.getByRole("group", { name: "Spoken reply" });
  await expect(reply.getByText("Speaking", { exact: true })).toBeVisible({ timeout: 5_000 });
  await main.getByRole("textbox", { name: "Message" }).click();
  await expect(reply.getByText("Listening", { exact: true })).toBeVisible();
  await expect(reply.getByText(/words? not said/)).toBeVisible();
  await reply.getByRole("button", { name: "Continue" }).click();
  await expect(reply.getByText("Speaking", { exact: true })).toBeVisible();
  await main.getByRole("button", { name: "Replay the whole turn" }).click();
  await expect(reply.getByText("Thinking", { exact: true })).toBeVisible();
});
