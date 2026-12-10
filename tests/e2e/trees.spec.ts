import { expect, test } from "@playwright/test";

/** Tree identity journeys: directory → profile → project, and the QR tag. */

test.describe("tree directory", () => {
  test("lists every tree and filters by status", async ({ page }) => {
    await page.goto("/trees");
    await expect(page.getByRole("status")).toHaveText("Showing all 11 trees");
    await page.getByRole("link", { name: /Needs attention/ }).click();
    await expect(page).toHaveURL(/\/trees\?status=needs_attention$/);
    await expect(page.getByRole("status")).toHaveText("2 needs attention of 11 trees");
    await page.getByRole("link", { name: /Faidherbia albida/ }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-F8DH4P$/);
  });
});

test.describe("tree profile", () => {
  test("shows the tree, its dated visits and a QR tag for its own address", async ({ page }) => {
    await page.goto("/trees/EGX-T-W4NZ2A");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cordia africana");
    const visits = page.getByRole("region", { name: "Visit by visit" }).getByRole("listitem");
    await expect(visits).toHaveCount(6);
    await expect(visits.first()).toContainText("5 Oct 2026");
    await expect(
      page.getByRole("img", { name: "QR code that opens the profile of tree EGX-T-W4NZ2A" }),
    ).toBeVisible();
    await expect(page.getByText(/\/trees\/EGX-T-W4NZ2A$/)).toBeVisible();
    await page.getByRole("link", { name: /Sidama Shade-Coffee Agroforestry/ }).click();
    await expect(page).toHaveURL(/\/projects\/sidama-shade-coffee-agroforestry$/);
  });

  test("a tree ID in a project's register opens its profile", async ({ page }) => {
    await page.goto("/projects/entoto-ridge-native-canopy");
    await page.getByRole("link", { name: "EGX-T-7JP2KQ" }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-7JP2KQ$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Juniperus procera");
  });

  test("unknown or malformed IDs are not found", async ({ page }) => {
    for (const id of ["EGX-T-ZZZZZZ", "not-a-tree"]) {
      const response = await page.goto(`/trees/${id}`);
      expect(response?.status()).toBe(404);
    }
  });
});
