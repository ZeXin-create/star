import { test as setup } from "@playwright/test";
import {
  ensureUser,
  loginViaUI,
  OWNER_CREDS,
  OWNER_STATE,
  PARTNER_CREDS,
  PARTNER_STATE,
} from "./helpers";

setup("authenticate owner", async ({ page, request }) => {
  await ensureUser(request, OWNER_CREDS);
  await loginViaUI(page, OWNER_CREDS);
  await page.context().storageState({ path: OWNER_STATE });
});

setup("authenticate partner", async ({ page, request }) => {
  await ensureUser(request, PARTNER_CREDS);
  await loginViaUI(page, PARTNER_CREDS);
  await page.context().storageState({ path: PARTNER_STATE });
});
