import { expect, test as base, type Page } from "@playwright/test";

/** Every test also fails on an uncaught error in the page. */
export const test = base.extend<{ errors: void }>({
  errors: [
    async ({ page }, use) => {
      const seen: string[] = [];
      page.on("pageerror", (e) => seen.push(e.message));
      await use();
      expect(seen).toEqual([]);
    },
    { auto: true },
  ],
});

/** Open a block page and return its live preview. */
export async function open(page: Page, slug: string, query = "") {
  await page.goto(`/blocks/${slug}${query}`);
  await page.waitForLoadState("networkidle");
  return page.getByRole("main");
}

export { expect };
