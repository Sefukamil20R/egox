/**
 * "Sign out of all devices" ends every session on the server. It runs last, after
 * all other dashboard tests (see playwright.config.ts).
 */
import { expect, test } from "@playwright/test";
import { accountAction, signIn, useOwnClientAddress } from "../support/admin";

test("signing out of all devices ends sessions in other browsers", async ({
  browser,
}, testInfo) => {
  const elsewhere = await browser.newContext();
  const here = await browser.newContext();
  await useOwnClientAddress(elsewhere, testInfo);
  await useOwnClientAddress(here, testInfo);
  const otherPage = await elsewhere.newPage();
  const page = await here.newPage();
  await signIn(otherPage);
  await signIn(page);

  await accountAction(page, /^Sign out of all devices/);
  await expect(page).toHaveURL(/\/admin\/login\?signed-out=1$/);

  await otherPage.goto("/admin/projects");
  await expect(otherPage).toHaveURL(/\/admin\/login$/);
  await elsewhere.close();
  await here.close();
});
