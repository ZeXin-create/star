import { test, expect } from "@playwright/test";
import { OWNER_STATE, PARTNER_STATE, preparePage } from "./helpers";

test.describe("伴侣协作", () => {
  test("邀请码绑定后伴侣相册显示共有标签", async ({ browser }) => {
    const albumName = `E2E伴侣相册-${Date.now()}`;

    const ownerContext = await browser.newContext({
      storageState: OWNER_STATE,
    });
    const ownerPage = await ownerContext.newPage();
    await preparePage(ownerPage);

    await ownerPage.goto("/dashboard");
    await ownerPage.getByPlaceholder(/相册名称|album/i).fill(albumName);
    await ownerPage.getByRole("button", { name: /创建相册|create/i }).click();
    await ownerPage.waitForURL(/\/album\/[0-9a-f-]+/, { timeout: 20_000 });

    await ownerPage.getByRole("button", { name: "设置" }).click();
    await expect(ownerPage.getByRole("heading", { name: "相册设置" })).toBeVisible();

    const inviteCodeEl = ownerPage.locator("code").filter({
      hasText: /^[A-Z0-9]{6,8}$/,
    });
    await expect(inviteCodeEl).toBeVisible({ timeout: 10_000 });
    const inviteCode = (await inviteCodeEl.textContent())?.trim();
    expect(inviteCode).toBeTruthy();

    await ownerPage.keyboard.press("Escape");

    const partnerContext = await browser.newContext({
      storageState: PARTNER_STATE,
    });
    const partnerPage = await partnerContext.newPage();
    await preparePage(partnerPage);

    await partnerPage.goto("/dashboard");
    await partnerPage.getByLabel("输入邀请码加入伴侣相册").fill(inviteCode!);
    await partnerPage.getByRole("button", { name: "加入" }).click();

    await partnerPage
      .locator(".star-orbit-overlay")
      .waitFor({
        state: "detached",
        timeout: 10_000,
      })
      .catch(() => {});

    const partnerCard = partnerPage
      .locator("#dashboard-album-grid a")
      .filter({ hasText: albumName });
    await expect(partnerCard).toBeVisible({ timeout: 15_000 });
    await expect(partnerCard.locator(".heartbeat-icon").first()).toBeVisible();

    await partnerCard.hover();
    await expect(partnerPage.getByText("与 TA 共有")).toBeVisible();

    await ownerContext.close();
    await partnerContext.close();
  });
});
