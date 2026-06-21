import { test, expect } from "@playwright/test";
import { preparePage, SAMPLE_IMAGE, waitForBookCanvas } from "./helpers";

test.describe("相册创建 → 上传 → 分享", () => {
  test("访客可通过分享链接看到书本翻页组件", async ({ page, browser }) => {
    await preparePage(page);

    const albumName = `E2E相册-${Date.now()}`;

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.getByPlaceholder(/相册名称|album/i).fill(albumName);
    await page.getByRole("button", { name: /创建相册|create/i }).click();

    await page.waitForURL(/\/album\/[0-9a-f-]+/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: albumName })).toBeVisible({
      timeout: 15_000,
    });

    await page.getByRole("button", { name: "上传照片" }).click();
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles(SAMPLE_IMAGE);

    await expect(page.getByText(/上传中|100%/)).toBeHidden({ timeout: 60_000 });
    await waitForBookCanvas(page);

    const publicCheckbox = page.getByRole("checkbox", { name: "公开分享" });
    if (!(await publicCheckbox.isChecked())) {
      await publicCheckbox.check();
    }

    const previewLink = page.getByRole("link", { name: "预览" });
    await expect(previewLink).toBeVisible({ timeout: 10_000 });
    const sharePath = await previewLink.getAttribute("href");
    expect(sharePath).toMatch(/^\/share\//);

    const guestContext = await browser.newContext();
    const guestPage = await guestContext.newPage();
    await guestPage.goto(sharePath!);

    await expect(guestPage.getByRole("heading", { name: albumName })).toBeVisible({
      timeout: 30_000,
    });
    await waitForBookCanvas(guestPage);

    await guestContext.close();
  });
});
