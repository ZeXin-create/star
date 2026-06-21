import { test, expect } from "@playwright/test";

test("home page loads with skip link and main landmark", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#main-content")).toBeVisible();
  const skip = page.getByRole("link", { name: /跳到主要内容|skip/i });
  await expect(skip).toBeAttached();
});

test("login page is keyboard reachable", async ({ page }) => {
  await page.goto("/auth/login");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();
});
