import { test, expect } from "@playwright/test";
import { collectPageErrors, preparePage } from "./helpers";

test.describe("银河星链", () => {
  test("页面加载无 JS 错误且 Canvas 存在", async ({ page }) => {
    await preparePage(page);
    const errors = collectPageErrors(page);

    await page.goto("/galaxy");
    await expect(page.getByRole("heading", { name: "银河星链" })).toBeVisible();
    await expect(page.getByText("GALAXY STAR CHAIN")).toBeVisible();

    const loader = page.getByText("星链加载中…");
    if (await loader.count()) {
      await loader.waitFor({ state: "hidden", timeout: 60_000 });
    }

    await expect(page.locator("canvas").first()).toBeVisible({
      timeout: 60_000,
    });

    await page.waitForTimeout(1500);
    expect(errors).toEqual([]);
  });
});
