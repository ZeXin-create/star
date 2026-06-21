import { defineConfig, devices } from "@playwright/test";

const apiUrl = process.env.PLAYWRIGHT_API_URL ?? "http://127.0.0.1:8000";
const webUrl = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: "list",
  timeout: 120_000,
  use: {
    baseURL: webUrl,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /auth\.setup\.ts/,
    },
    {
      name: "smoke",
      testMatch: /smoke\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "galaxy",
      testMatch: /galaxy\.spec\.ts/,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "visual-matrix",
      testMatch: /ui-visual-matrix\.spec\.ts/,
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "authenticated",
      testMatch: /album-share-flow\.spec\.ts|partner-collab\.spec\.ts/,
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth/owner.json",
      },
    },
  ],
  webServer: process.env.CI
    ? undefined
    : [
        {
          command:
            "cd backend && .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000",
          url: `${apiUrl}/docs`,
          reuseExistingServer: true,
          timeout: 120_000,
        },
        {
          command: "npm run dev",
          url: webUrl,
          reuseExistingServer: true,
          timeout: 120_000,
        },
      ],
});
