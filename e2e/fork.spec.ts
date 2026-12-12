import { expect, open, test } from "./helpers";

/** The trip chat on the block page. It only plays by itself on the wall tile. */
async function trip(page: Parameters<typeof open>[0], query = "") {
  const main = await open(page, "fork", query);
  return { main, thread: main.getByRole("log", { name: "Conversation" }) };
}

test("fork: a clear best answer is a sentence, and Yes sends it", async ({ page }) => {
  const { thread } = await trip(page);
  await expect(thread.locator("[data-look=sentence]")).toBeVisible();
  await thread.getByRole("button", { name: "Yes, Lisbon" }).click();
  await expect(thread).toContainText("Lisbon");
  await expect(thread.locator("[data-look=chips]")).toBeVisible();
});

test("fork: Show other places opens the list with the recommendation picked", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Show other places" }).click();
  await expect(thread.locator("[data-look=list]")).toBeVisible();
  await expect(thread.getByRole("radio", { name: /Lisbon/ })).toBeChecked();
  await thread.getByRole("radio", { name: /Porto/ }).click();
  await thread.getByRole("button", { name: "Continue" }).click();
  await expect(thread.getByText("Porto", { exact: true })).toBeVisible();
});

test("fork: short options are chips, and one tap answers", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Yes, Lisbon" }).click();
  await expect(thread.getByRole("button", { name: /Two of us/ })).toHaveAttribute("aria-pressed", "true");
  await thread.getByRole("button", { name: "A group" }).click();
  await expect(thread.getByText("A group", { exact: true })).toBeVisible();
  await expect(thread.getByText("What do you want to do there?")).toBeVisible();
});

test("fork: several picks are a checklist with the recommendations ticked", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Yes, Lisbon" }).click();
  await thread.getByRole("button", { name: /Two of us/ }).click();
  await expect(thread.getByRole("checkbox", { name: /Food/ })).toBeChecked();
  await expect(thread.getByRole("checkbox", { name: /Beaches/ })).toBeChecked();
  await thread.getByRole("checkbox", { name: /Museums/ }).click();
  await thread.getByRole("button", { name: "Continue with 3" }).click();
  await expect(thread.getByText("Food, Beaches and Museums")).toBeVisible();
});

test("fork: an open question is a text field, and the chat ends", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Yes, Lisbon" }).click();
  await thread.getByRole("button", { name: /Two of us/ }).click();
  await thread.getByRole("button", { name: "Continue with 2" }).click();
  await thread.getByRole("textbox").fill("Under $1,500");
  await thread.getByRole("button", { name: "Send answer" }).click();
  await expect(thread.getByText("Under $1,500", { exact: true })).toBeVisible();
  await expect(thread).toContainText("Nothing is booked");
});

test("fork: the pill at the end of the row is a field you type into, with no extra tap", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Yes, Lisbon" }).click();
  const own = thread.getByRole("textbox", { name: "Your own answer" });
  await own.fill("Just my sister");
  await expect(thread.getByRole("button", { name: /Two of us/ })).toHaveAttribute("aria-pressed", "false");
  await own.press("Enter");
  await expect(thread.getByText("Just my sister", { exact: true })).toBeVisible();
});

test("fork: the send arrow on the pill field sends too", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Yes, Lisbon" }).click();
  await thread.getByRole("textbox", { name: "Your own answer" }).fill("Me and Sam");
  await thread.getByRole("button", { name: "Send answer" }).click();
  await expect(thread.getByText("Me and Sam", { exact: true })).toBeVisible();
});

test("fork: in a list the own answer is a field, not a checkbox, and typing replaces the pick", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Show other places" }).click();
  await expect(thread.getByRole("radio")).toHaveCount(3);
  const own = thread.getByRole("textbox", { name: "Your own answer" });
  await own.fill("Vienna");
  await expect(thread.getByRole("radio", { name: /Lisbon/ })).not.toBeChecked();
  await thread.getByRole("button", { name: "Send answer" }).click();
  await expect(thread.getByText("Vienna", { exact: true })).toBeVisible();
});

test("fork: in a checklist what you type is added to your ticks", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Yes, Lisbon" }).click();
  await thread.getByRole("button", { name: /Two of us/ }).click();
  await expect(thread.getByRole("checkbox")).toHaveCount(4);
  await thread.getByRole("textbox", { name: "Your own answer" }).fill("Fado night");
  await thread.getByRole("button", { name: "Continue with 3" }).click();
  await expect(thread.getByText("Food, Beaches and Fado night")).toBeVisible();
});

test("fork: skip, then change the last answer", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Skip" }).click();
  await expect(thread.locator("p", { hasText: /^Skip$/ })).toBeVisible();
  await thread.getByRole("button", { name: "Change last answer" }).click();
  await expect(thread.locator("[data-look=sentence]")).toBeVisible();
});

test("fork: the keyboard works, and focus follows the next question", async ({ page }) => {
  const { thread } = await trip(page);
  const yes = thread.getByRole("button", { name: "Yes, Lisbon" });
  await yes.focus();
  await page.keyboard.press("Enter");
  await expect(thread.locator("[data-look=chips] button").first()).toBeFocused();
});

test("fork: a double press answers once", async ({ page }) => {
  const { thread } = await trip(page);
  await thread.getByRole("button", { name: "Yes, Lisbon" }).dblclick();
  await expect(thread.getByText("Lisbon", { exact: true })).toHaveCount(1);
});

for (const [story, first] of [["dinner", /Quick/], ["email", "Polite"], ["summary", "Half a page"]] as const) {
  test(`fork: the ${story} story starts with its own question`, async ({ page }) => {
    const { main } = await trip(page, `?story=${story}`);
    await expect(main.getByRole("log").getByText(first).first()).toBeVisible();
  });
}

test("fork: the wall tile plays by itself and stops on touch", async ({ page }) => {
  await page.goto("/");
  const tile = page.locator("[data-story]").first();
  await expect(tile).toHaveAttribute("data-playing", "true");
  await tile.click({ position: { x: 20, y: 20 } });
  await expect(tile).not.toHaveAttribute("data-playing", "true");
});
