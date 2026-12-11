import { expect, test } from "@playwright/test";

/**
 * The homepage entrance: once per browser session, skippable, never on
 * internal navigation, and never under reduced motion.
 */
test.describe("brand entrance", () => {
  test.beforeEach(async ({ context }) => {
    await context.clearCookies();
  });

  test("plays on the first visit, can be skipped, and does not replay", async ({ page }) => {
    await page.goto("/");
    const intro = page.locator("#brand-intro");
    const skip = page.getByRole("button", { name: "Skip intro" });
    await expect(intro).toBeVisible();
    await skip.click();
    await expect(intro).toBeHidden();
    await expect(page.getByRole("link", { name: "Open the project map" })).toBeVisible();

    await page.goto("/projects");
    await page.getByRole("link", { name: "E-GOX home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("#brand-intro")).toBeHidden();
    await page.reload();
    await expect(page.locator("#brand-intro")).toBeHidden();
  });

  test("ends on its own and hands over to the homepage", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#brand-intro")).toBeHidden({ timeout: 5_000 });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("is skipped entirely when reduced motion is preferred", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("#brand-intro")).toBeHidden();
    await expect(page.getByRole("link", { name: "Open the project map" })).toBeVisible();
  });

  test("a visitor who arrives on another page does not get it later", async ({ page }) => {
    await page.goto("/about");
    await page.goto("/");
    await expect(page.locator("#brand-intro")).toBeHidden();
  });

  test("never covers other pages", async ({ page }) => {
    await page.goto("/trees");
    await expect(page.locator("#brand-intro")).toBeHidden();
    await expect(page.getByRole("button", { name: "Skip intro" })).toBeHidden();
  });
});
