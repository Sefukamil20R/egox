import { expect, test } from "@playwright/test";
import { decodeQrPng } from "../support/decode-qr";

/**
 * Tree identity journeys: directory → profile → project, and the QR tag.
 * The e2e server runs with APP_BASE_URL set to its own address, so a decoded
 * code must be exactly that origin plus the tree's canonical path.
 */

const ID = "EGX-T-W4NZ2A";

test.describe("tree directory", () => {
  test("searches by ID, species or place, and filters by status", async ({ page }) => {
    await page.goto("/trees");
    const status = page.getByRole("status");
    await expect(status).toHaveText("Showing all 11 trees");

    await page.getByRole("searchbox", { name: /Search trees/ }).fill("egx-t-w4nz2a");
    await expect(page).toHaveURL(/\/trees\?q=egx-t-w4nz2a$/);
    await expect(status).toHaveText("1 of 11 trees match");

    await page.getByRole("searchbox", { name: /Search trees/ }).fill("");
    await expect(status).toHaveText("Showing all 11 trees");
    await page.getByRole("button", { name: "Status" }).click();
    await page.getByRole("menuitemradio", { name: /Needs attention/ }).click();
    await expect(page).toHaveURL(/\/trees\?status=needs_attention$/);
    await expect(status).toHaveText("2 of 11 trees match");
    await page.getByRole("link", { name: /Faidherbia albida/ }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-F8DH4P$/);
  });

  test("the condition overview counts every tree and filters by condition", async ({ page }) => {
    await page.goto("/trees");
    const overview = page.getByRole("navigation", { name: /By condition/ });
    const needsAttention = overview.getByRole("link", { name: /Needs attention/ });
    await expect(needsAttention).toContainText("2");
    await needsAttention.click();
    await expect(page).toHaveURL(/\/trees\?status=needs_attention$/);
    await expect(page.getByRole("status")).toHaveText("2 of 11 trees match");
    await expect(needsAttention).toHaveAttribute("aria-current", "true");
    // Choosing it again clears the filter.
    await needsAttention.click();
    await expect(page.getByRole("status")).toHaveText("Showing all 11 trees");
  });

  test("filters by project from a profile and explains an empty result", async ({ page }) => {
    await page.goto("/trees?project=sidama-shade-coffee-agroforestry");
    await expect(page.getByRole("button", { name: /Project.*Sidama Shade-Coffee/ })).toBeVisible();
    await expect(page.getByRole("status")).toHaveText("3 of 11 trees match");

    await page.goto("/trees?q=no-such-tree");
    await expect(page.getByText("No trees match")).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(page.getByRole("status")).toHaveText("Showing all 11 trees");
  });
});

test.describe("tree profile", () => {
  test("shows identity, place, planter, project and dated visits newest first", async ({
    page,
  }) => {
    await page.goto(`/trees/${ID}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cordia africana");
    const details = page.getByRole("region", { name: "Registry record" });
    await expect(details).toContainText(ID);
    await expect(details).toContainText("Wanza Grove Youth Circle");
    await expect(details).toContainText("28 Jun 2024");
    await expect(details).toContainText("Sidama");

    const visits = page.getByRole("region", { name: "Visit by visit" }).getByRole("listitem");
    await expect(visits).toHaveCount(6);
    await expect(visits.first()).toContainText("5 Oct 2026");
    await expect(visits.first()).toContainText("Latest");
    await expect(visits.last()).toContainText("28 Jun 2024");
    // Visits are grouped by year and dated from planting.
    await expect(visits.first()).toContainText("2026");
    await expect(visits.first()).toContainText("after planting");
    await expect(visits.last()).toContainText("Planting day");
    await expect(page.getByRole("region", { name: "Condition over time" })).toContainText(
      "6 visits from 28 Jun 2024 to 5 Oct 2026.",
    );
  });

  test("the QR code on the page scans to this profile's public URL", async ({ page, baseURL }) => {
    await page.goto(`/trees/${ID}`);
    const code = page
      .getByRole("region", { name: "This tree’s tag" })
      .getByRole("img", { name: `QR code that opens the profile of tree ${ID}` });
    await code.scrollIntoViewIfNeeded();
    const scanned = decodeQrPng(await code.screenshot());
    expect(scanned).toBe(`${baseURL}/trees/${ID}`);

    await page.goto(scanned!);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cordia africana");
  });

  test("the PNG and SVG downloads carry the same URL", async ({ page, baseURL }) => {
    await page.goto(`/trees/${ID}`);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: `PNG QR code for ${ID}` }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(`egox-tree-${ID}.png`);
    const { readFile } = await import("node:fs/promises");
    expect(decodeQrPng(await readFile((await download.path())!))).toBe(`${baseURL}/trees/${ID}`);

    const svg = await page.request.get(`/trees/${ID}/qr?format=svg`);
    expect(svg.headers()["content-type"]).toContain("image/svg+xml");
    expect(svg.headers()["content-disposition"]).toContain(`egox-tree-${ID}.svg`);
    expect(await svg.text()).toContain(`${baseURL}/trees/${ID}`);
  });

  test("links to its project and to the other trees in it", async ({ page }) => {
    await page.goto(`/trees/${ID}`);
    const siblings = page.getByRole("region", { name: /More trees in Sidama Shade-Coffee/ });
    await expect(siblings.getByRole("link")).toHaveCount(3);
    await siblings.getByRole("link", { name: /EGX-T-A9GM3F/ }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-A9GM3F$/);
    await page.getByRole("link", { name: /Part of the project/ }).click();
    await expect(page).toHaveURL(/\/projects\/sidama-shade-coffee-agroforestry$/);
    await page.getByRole("link", { name: "EGX-T-W4NZ2A" }).filter({ visible: true }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-W4NZ2A$/);
  });

  test("the print tag carries a scannable code and the essentials", async ({ page, baseURL }) => {
    await page.goto(`/trees/${ID}`);
    await page.getByRole("link", { name: "Open the printable tag" }).click();
    await expect(page).toHaveURL(new RegExp(`/trees/${ID}/tag$`));
    const tag = page.getByRole("article", { name: `Tag for tree ${ID}` });
    await expect(tag).toContainText("Cordia africana");
    await expect(tag).toContainText("Sidama Shade-Coffee Agroforestry");
    await expect(page.getByRole("button", { name: "Print tag" })).toBeVisible();

    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("banner")).toBeHidden();
    await expect(page.getByRole("button", { name: "Print tag" })).toBeHidden();
    const code = tag.getByRole("img", { name: /QR code/ });
    expect(decodeQrPng(await code.screenshot())).toBe(`${baseURL}/trees/${ID}`);
  });
});

test.describe("tree addresses", () => {
  test("an ID typed in lower case redirects to the canonical profile", async ({ page }) => {
    await page.goto("/trees/egx-t-w4nz2a");
    await expect(page).toHaveURL(new RegExp(`/trees/${ID}$`));
  });

  test("unknown or malformed IDs show a tree lookup, with a 404", async ({ page }) => {
    for (const id of ["EGX-T-ZZZZZZ", "not-a-tree", "EGX-T-W4NZ2U"]) {
      const response = await page.goto(`/trees/${id}`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "No tree has this ID." })).toBeVisible();
    }
    await page.getByRole("searchbox", { name: "Tree ID, species or place" }).fill("cordia");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/trees\?q=cordia$/);
  });

  test("the QR route refuses unknown trees and formats", async ({ request }) => {
    expect((await request.get("/trees/EGX-T-ZZZZZZ/qr")).status()).toBe(404);
    expect((await request.get("/trees/not-a-tree/qr")).status()).toBe(404);
    expect((await request.get(`/trees/${ID}/qr?format=gif`)).status()).toBe(400);
    expect((await request.get("/trees/EGX-T-ZZZZZZ/tag")).status()).toBe(404);
  });
});

test.describe("visit rings", () => {
  test("a tree profile draws one ring per visit and steps through them with the keyboard", async ({
    page,
  }) => {
    await page.goto("/trees/EGX-T-W4NZ2A");
    const rings = page.getByRole("group", { name: /^Visit rings: 6 visits from 28 Jun 2024/ });
    await expect(rings).toBeVisible();
    await expect(rings.locator("path")).toHaveCount(6);
    await rings.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText("10 Dec 2025 · Healthy", { exact: true })).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByText("15 Jun 2025 · Healthy", { exact: true })).toBeVisible();
  });

  test("the tree directory shows each tree as a card with its visits, oldest to latest", async ({
    page,
  }) => {
    await page.goto("/trees");
    const card = page.getByRole("listitem").filter({ hasText: "EGX-T-W4NZ2A" });
    const summary = card.getByRole("img", { name: /^6 visits: planted, .*healthy$/ });
    await expect(summary).toBeVisible();
    await expect(summary.locator("span.rounded-full")).toHaveCount(6);
  });
});
