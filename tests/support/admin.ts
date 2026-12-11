/**
 * Shared by the Playwright config and the management dashboard specs. These
 * values exist only for the isolated test server on port 3101 and its
 * throwaway database; real values come from the deployment environment.
 */
import {
  expect,
  type BrowserContext,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";

export const E2E_ADMIN_PASSCODE = "e2e-only-management-passcode";
export const E2E_SESSION_SECRET = "e2e-only-session-secret-not-used-anywhere-else";

/**
 * Each test signs in from its own address (the test server trusts
 * X-Forwarded-For), so the per-client sign-in limit can be tested without
 * blocking other tests.
 */
export async function useOwnClientAddress(context: BrowserContext, testInfo: TestInfo) {
  let hash = 0;
  for (const char of `${testInfo.project.name}:${testInfo.testId}:${testInfo.retry}`) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  const address = `10.${(hash >>> 16) & 255}.${(hash >>> 8) & 255}.${hash & 255}`;
  await context.setExtraHTTPHeaders({ "x-forwarded-for": address });
}

export async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Passcode", { exact: true }).fill(E2E_ADMIN_PASSCODE);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
}

/** A calendar date `days` before today (UTC), as the date inputs expect. */
export function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

/** Picks an option from one of the dashboard's dropdowns (field label, then option label). */
export async function choose(scope: Locator | Page, label: string, option: string) {
  const page = "page" in scope ? scope.page() : scope;
  await scope.getByRole("combobox", { name: label, exact: true }).click();
  await page
    .getByRole("listbox")
    .getByRole("option", { name: new RegExp(`^${option.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`) })
    .click();
  await expect(page.getByRole("listbox")).toHaveCount(0);
}

/** Opens the account menu and picks an item, e.g. "Sign out" (exact) or /^Sign out of all/. */
export async function accountAction(page: Page, item: string | RegExp) {
  await page.getByRole("button", { name: /^Management/ }).click();
  await page.getByRole("menuitem", { name: item, exact: true }).click();
}
