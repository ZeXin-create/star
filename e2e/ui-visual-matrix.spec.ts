import { test } from "@playwright/test";
import {
  ensureVisualMatrixFixture,
  OWNER_STATE,
  preparePage,
  type VisualMatrixFixture,
  waitForBookCanvas,
} from "./helpers";

const OUT_DIR = "test-results/ui-matrix";

const PUBLIC_SCREENS: { name: string; path: string; waitMs?: number }[] = [
  { name: "01-home", path: "/" },
  { name: "02-login", path: "/auth/login" },
  { name: "03-register", path: "/auth/register" },
  { name: "09-galaxy", path: "/galaxy", waitMs: 3000 },
  { name: "10-diary", path: "/diary", waitMs: 1500 },
  { name: "11-time-capsule", path: "/time-capsule", waitMs: 1500 },
];

async function applyTheme(
  page: import("@playwright/test").Page,
  theme: "dark" | "light",
) {
  await page.evaluate((t) => {
    document.documentElement.dataset.theme = t;
    document.documentElement.style.colorScheme = t;
    try {
      localStorage.setItem("stellar-color-mode", t);
    } catch {
      // ignore
    }
  }, theme);
}

async function captureScreen(
  page: import("@playwright/test").Page,
  name: string,
  theme: "dark" | "light",
  viewport: "desktop" | "mobile",
) {
  await page.screenshot({
    path: `${OUT_DIR}/${name}-${theme}-${viewport}.png`,
    fullPage: true,
  });
}

test.describe("UI visual matrix — public screens", () => {
  test.beforeEach(async ({ page }) => {
    await preparePage(page);
  });

  for (const screen of PUBLIC_SCREENS) {
    for (const theme of ["dark", "light"] as const) {
      test(`${screen.name} ${theme} desktop`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 720 });
        await page.goto(screen.path);
        await applyTheme(page, theme);
        if (screen.waitMs) await page.waitForTimeout(screen.waitMs);
        await captureScreen(page, screen.name, theme, "desktop");
      });

      test(`${screen.name} ${theme} mobile`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(screen.path);
        await applyTheme(page, theme);
        if (screen.waitMs) await page.waitForTimeout(screen.waitMs);
        await captureScreen(page, screen.name, theme, "mobile");
      });
    }
  }

  test("01-home dark reduced-motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await applyTheme(page, "dark");
    await page.waitForTimeout(2000);
    await page.screenshot({
      path: `${OUT_DIR}/01-home-dark-reduced-motion-desktop.png`,
      fullPage: true,
    });
  });

  test("01-home light full page with preview", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await applyTheme(page, "light");
    await page
      .getByRole("heading", { name: /先看一眼|see stellar|شاهد ستيلار/i })
      .waitFor({ timeout: 15_000 });
    await page.waitForTimeout(600);
    await page.screenshot({
      path: `${OUT_DIR}/01-home-light-preview-full-desktop.png`,
      fullPage: true,
    });
  });

  test("01-home dark mobile nav menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await applyTheme(page, "dark");
    await page
      .getByRole("button", { name: /open navigation|打开导航|فتح قائمة/i })
      .click();
    await page.getByRole("heading", { name: /menu|导航|التنقل/i }).waitFor();
    await page.waitForTimeout(300);
    await page.screenshot({
      path: `${OUT_DIR}/01-home-dark-nav-menu-mobile.png`,
      fullPage: false,
    });
  });

  test("01-home ar RTL desktop", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("stellar-locale", "ar");
    });
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");
    await applyTheme(page, "dark");
    await page.waitForTimeout(1500);
    await page.screenshot({
      path: `${OUT_DIR}/01-home-dark-ar-desktop.png`,
      fullPage: true,
    });
  });
});

test.describe("UI visual matrix — authenticated screens", () => {
  test.use({ storageState: OWNER_STATE });

  let fixture: VisualMatrixFixture;

  test.beforeAll(async ({ request }) => {
    fixture = await ensureVisualMatrixFixture(request);
  });

  test.beforeEach(async ({ page }) => {
    await preparePage(page);
  });

  for (const theme of ["dark", "light"] as const) {
    test(`04-dashboard ${theme} desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto("/dashboard");
      await applyTheme(page, theme);
      await page.waitForTimeout(1200);
      await captureScreen(page, "04-dashboard", theme, "desktop");
    });

    test(`05-album-detail ${theme} desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/album/${fixture.albumId}`);
      await applyTheme(page, theme);
      await page
        .getByRole("heading", { name: fixture.albumName })
        .waitFor({ timeout: 30_000 });
      await page.waitForTimeout(800);
      await captureScreen(page, "05-album-detail", theme, "desktop");
    });

    test(`06-share ${theme} desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/share/${fixture.shareId}`);
      await applyTheme(page, theme);
      await page
        .getByRole("heading", { name: fixture.albumName })
        .waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1500);
      await captureScreen(page, "06-share", theme, "desktop");
    });

    test(`07-album-settings ${theme} desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/album/${fixture.albumId}`);
      await applyTheme(page, theme);
      await page.getByRole("button", { name: /设置|settings/i }).click();
      await page.getByRole("heading", { name: /相册设置|album settings/i }).waitFor({
        timeout: 15_000,
      });
      await page.waitForTimeout(400);
      await captureScreen(page, "07-album-settings", theme, "desktop");
    });

    test(`08-album-reading ${theme} desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/album/${fixture.albumId}`);
      await applyTheme(page, theme);
      await page.getByRole("button", { name: /阅读|read/i }).click();
      await waitForBookCanvas(page);
      await page.waitForTimeout(800);
      await captureScreen(page, "08-album-reading", theme, "desktop");
    });

    test(`09-photo-lightbox ${theme} desktop`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/album/${fixture.albumId}`);
      await applyTheme(page, theme);
      await page.locator('[id^="photo-cell-"]').first().click({ timeout: 30_000 });
      await page.locator(".z-lightbox").waitFor({ state: "visible", timeout: 10_000 });
      await page.waitForTimeout(400);
      await captureScreen(page, "09-photo-lightbox", theme, "desktop");
    });
  }
});
