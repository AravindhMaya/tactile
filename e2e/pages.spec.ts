import registry from "../lib/registry.json" with { type: "json" };
import { expect, open, test } from "./helpers";

for (const block of registry.blocks) {
  test(`${block.slug}: loads and fits a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const main = await open(page, block.slug);
    await expect(main.getByRole("heading", { name: block.name }).first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });

  test(`${block.slug}: usage imports the component it renders`, async ({ page }) => {
    const main = await open(page, block.slug);
    await main.getByRole("group", { name: "View" }).getByText("Code", { exact: true }).click();
    await expect(main.locator('pre[aria-label="Usage"]')).toContainText(`import ${block.component} from "@/components/${block.slug}/${block.component}"`);
  });
}
