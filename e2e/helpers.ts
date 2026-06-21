import { expect, type APIRequestContext, type Page } from "@playwright/test";
import path from "path";

export const API_BASE = process.env.PLAYWRIGHT_API_URL ?? "http://127.0.0.1:8000";

export const AUTH_DIR = path.join(__dirname, ".auth");
export const OWNER_STATE = path.join(AUTH_DIR, "owner.json");
export const PARTNER_STATE = path.join(AUTH_DIR, "partner.json");

export const SAMPLE_IMAGE = path.join(__dirname, "fixtures", "sample.png");

export const OWNER_CREDS = {
  email: process.env.E2E_OWNER_EMAIL ?? "e2e-owner@stellar.test",
  password: process.env.E2E_PASSWORD ?? "password123",
  nickname: "E2E Owner",
};

export const PARTNER_CREDS = {
  email: process.env.E2E_PARTNER_EMAIL ?? "e2e-partner@stellar.test",
  password: process.env.E2E_PASSWORD ?? "password123",
  nickname: "E2E Partner",
};

export async function ensureUser(
  request: APIRequestContext,
  creds: { email: string; password: string; nickname: string },
): Promise<void> {
  const register = await request.post(`${API_BASE}/api/auth/register`, {
    data: {
      email: creds.email,
      password: creds.password,
      nickname: creds.nickname,
    },
  });

  if (register.ok()) return;

  const login = await request.post(`${API_BASE}/api/auth/login`, {
    data: { account: creds.email, password: creds.password },
  });

  if (!login.ok()) {
    throw new Error(
      `Failed to ensure user ${creds.email}: register=${register.status()} login=${login.status()}`,
    );
  }
}

export async function preparePage(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem("stellar-onboarding-done", "1");
    localStorage.setItem("stellar-ambient-enabled", "0");
  });
}

export async function loginViaUI(
  page: Page,
  creds: { email: string; password: string },
): Promise<void> {
  await preparePage(page);
  await page.goto("/auth/login");
  await page.getByLabel(/账号|account/i).fill(creds.email);
  await page.getByLabel(/密码|password/i).fill(creds.password);
  await page.getByRole("button", { name: /^(登录|log in)/i }).click();
  await page.waitForURL("**/dashboard", { timeout: 30_000 });
}

export interface VisualMatrixFixture {
  albumId: string;
  shareId: string;
  albumName: string;
}

export async function getOwnerToken(request: APIRequestContext): Promise<string> {
  await ensureUser(request, OWNER_CREDS);
  const login = await request.post(`${API_BASE}/api/auth/login`, {
    data: { account: OWNER_CREDS.email, password: OWNER_CREDS.password },
  });
  if (!login.ok()) {
    throw new Error(`Owner login failed: ${login.status()}`);
  }
  const json = (await login.json()) as { token: string };
  return json.token;
}

/** Creates a public album with one sample photo for visual matrix screenshots. */
export async function ensureVisualMatrixFixture(
  request: APIRequestContext,
): Promise<VisualMatrixFixture> {
  const token = await getOwnerToken(request);
  const albumName = `UI Matrix ${Date.now()}`;
  const create = await request.post(`${API_BASE}/api/albums`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { name: albumName, is_public: true },
  });
  if (!create.ok()) {
    throw new Error(`Album create failed: ${create.status()}`);
  }
  const { album } = (await create.json()) as {
    album: { id: string; share_id: string };
  };

  const fs = await import("fs");
  const upload = await request.post(`${API_BASE}/api/albums/${album.id}/photos`, {
    headers: { Authorization: `Bearer ${token}` },
    multipart: {
      files: {
        name: "sample.png",
        mimeType: "image/png",
        buffer: fs.readFileSync(SAMPLE_IMAGE),
      },
    },
  });
  if (!upload.ok()) {
    throw new Error(`Photo upload failed: ${upload.status()}`);
  }

  return { albumId: album.id, shareId: album.share_id, albumName };
}

export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (/favicon|404|Failed to load resource|ResizeObserver/i.test(text)) return;
    errors.push(text);
  });
  return errors;
}

export async function waitForBookCanvas(page: Page): Promise<void> {
  await expectLoadingGone(page);
  await page.locator("canvas").first().waitFor({
    state: "visible",
    timeout: 60_000,
  });
}

async function expectLoadingGone(page: Page): Promise<void> {
  const loader = page.getByText("书本加载中…");
  if (await loader.count()) {
    await loader.waitFor({ state: "hidden", timeout: 60_000 });
  }
  const shareLoader = page.getByText("正在翻开星缘…");
  if (await shareLoader.count()) {
    await shareLoader.waitFor({ state: "hidden", timeout: 60_000 });
  }
}
