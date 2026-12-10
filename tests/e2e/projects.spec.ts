import { expect, test, type Page } from "@playwright/test";

/**
 * Project discovery journeys: home page → directory (list, grid, map) →
 * project record. All counts come from the dataset the e2e server is reset to.
 */

const status = (page: Page) => page.getByRole("status").filter({ hasText: /projects/ });

async function chooseFilter(page: Page, menu: RegExp, option: RegExp) {
  await page.getByRole("button", { name: menu }).click();
  await page.getByRole("menuitemradio", { name: option }).click();
}

test.describe("home page", () => {
  test("a marker on the hero map previews and opens its project", async ({ page }) => {
    await page.goto("/");
    const markers = page.getByRole("list", { name: "Projects on the map" });
    await expect(markers.getByRole("button")).toHaveCount(9);
    const marker = markers.getByRole("button", { name: /Lake Tana Shoreline Buffer/ });
    await marker.click();
    await expect(marker).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("link", { name: "Open project" }).click();
    await expect(page).toHaveURL(/\/projects\/lake-tana-shoreline-buffer$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lake Tana Shoreline Buffer");
  });

  test("the tree section shows a scannable tag for its tree", async ({ page }) => {
    await page.goto("/");
    const section = page.getByRole("region", { name: "Every tree carries its own story." });
    await expect(
      section.getByRole("img", { name: "QR code that opens the profile of tree EGX-T-W4NZ2A" }),
    ).toBeVisible();
    await section.getByRole("link", { name: /Open this tree.s profile/ }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-W4NZ2A$/);
  });

  test("the tree record excerpt comes from the database", async ({ page }) => {
    await page.goto("/");
    const record = page.getByRole("article", { name: /Cordia africana/ });
    await expect(record).toContainText("EGX-T-W4NZ2A");
    await expect(record).toContainText("Planted by");
    await expect(record.getByRole("listitem").first()).toBeVisible();
  });

  test("a category tile opens the directory already filtered", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("region", { name: "Find work by what it does." })
      .getByRole("link", { name: /Agroforestry/ })
      .click();
    await expect(page).toHaveURL(/\/projects\?category=agroforestry$/);
    await expect(status(page)).toHaveText("3 of 9 projects match");
    await expect(page.getByRole("button", { name: /Category.*Agroforestry/ })).toBeVisible();
  });
});

test.describe("project directory", () => {
  test("filters update the results and the URL immediately", async ({ page }) => {
    await page.goto("/projects");
    await expect(status(page)).toHaveText("Showing all 9 projects");

    await chooseFilter(page, /^Category$/, /Agroforestry/);
    await expect(page).toHaveURL(/category=agroforestry/);
    await expect(status(page)).toHaveText("3 of 9 projects match");

    // Facet counts reflect the other active filters.
    await page.getByRole("button", { name: /^Status$/ }).click();
    await expect(page.getByRole("menuitemradio", { name: /Paused 1 project$/ })).toBeVisible();
    await page.getByRole("menuitemradio", { name: /Paused/ }).click();
    await expect(status(page)).toHaveText("1 of 9 projects match");
    await expect(
      page.getByRole("heading", { name: "Rift Valley Faidherbia Parkland" }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Remove status filter/ }).click();
    await expect(status(page)).toHaveText("3 of 9 projects match");

    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(status(page)).toHaveText("Showing all 9 projects");
  });

  test("search narrows results and shows a helpful empty state", async ({ page }) => {
    await page.goto("/projects");
    const search = page.getByRole("searchbox", { name: /Search projects/ });
    await search.fill("tana");
    await expect(page).toHaveURL(/q=tana/);
    await expect(status(page)).toHaveText("1 of 9 projects match");

    await search.fill("no such place");
    await expect(page.getByText("No projects match")).toBeVisible();
    await page.getByRole("link", { name: "Clear filters" }).click();
    await expect(status(page)).toHaveText("Showing all 9 projects");
    await expect(search).toHaveValue("");
  });

  test("the browser back button restores the previous filters", async ({ page }) => {
    await page.goto("/projects?status=planned");
    await expect(status(page)).toHaveText("2 of 9 projects match");
    await chooseFilter(page, /Status.*Planned/, /Completed/);
    await expect(page).toHaveURL(/status=completed/);
    await page.goBack();
    await expect(page).toHaveURL(/status=planned/);
    await expect(status(page)).toHaveText("2 of 9 projects match");
  });

  test("invalid parameters are ignored rather than failing", async ({ page }) => {
    const response = await page.goto(
      "/projects?category=mining&status=%3Cscript%3E&region=Atlantis&view=globe",
    );
    expect(response?.status()).toBe(200);
    await expect(status(page)).toHaveText("Showing all 9 projects");
  });

  test("search works without JavaScript", async ({ browser, isMobile }) => {
    test.skip(isMobile, "One run is enough");
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/projects");
    await page.getByRole("searchbox", { name: /Search projects/ }).fill("konso");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/q=konso/);
    await expect(status(page)).toHaveText("1 of 9 projects match");
    await context.close();
  });

  test("the layout switch moves between list, grid and map", async ({ page, isMobile }) => {
    test.skip(isMobile, "The layout switch is shown on wide screens");
    await page.goto("/projects?category=agroforestry");
    const layout = page.getByRole("group", { name: "Layout" });

    await layout.getByRole("button", { name: "Grid" }).click();
    await expect(page).toHaveURL(/view=list/);
    await expect(page).toHaveURL(/category=agroforestry/);
    await expect(page.getByRole("region", { name: "Map of projects" })).toHaveCount(0);

    await layout.getByRole("button", { name: "Map", exact: true }).click();
    await expect(page).toHaveURL(/\/map\?category=agroforestry$/);
    await expect(page.getByRole("region", { name: "Map of projects" })).toBeVisible();
    await expect(
      page.getByRole("complementary", { name: "Projects on the map" }).getByRole("listitem"),
    ).toHaveCount(3);
  });

  test("choosing a project in the list shows it on the map", async ({ page, isMobile }) => {
    test.skip(isMobile, "The side-by-side map is shown on wide screens");
    await page.goto("/projects");
    const map = page.getByRole("region", { name: "Map of projects" });
    await expect(map).toBeVisible();
    await page.getByRole("button", { name: /Show on map.*Entoto Ridge Native Canopy/ }).click();
    const card = map.getByRole("article").filter({ hasText: "Entoto Ridge Native Canopy" });
    await expect(card.first()).toBeVisible({ timeout: 15_000 });
    await card.first().getByRole("link", { name: "Open project" }).click();
    await expect(page).toHaveURL(/\/projects\/entoto-ridge-native-canopy$/);
  });

  test("phones switch between the list and the map", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The floating switch is for phones");
    await page.goto("/projects");
    await page.getByRole("link", { name: "Show map" }).click();
    await expect(page).toHaveURL(/\/map$/);
    await expect(page.getByRole("region", { name: "Map of projects" })).toBeVisible();
    await page.getByRole("link", { name: "Show list" }).click();
    await expect(page).toHaveURL(/\/projects\?view=list$/);
  });
});

test.describe("project map page", () => {
  test("the list sits beside the map and old map links redirect here", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "The side list is shown on wide screens");
    await page.goto("/projects?view=map&status=planned");
    await expect(page).toHaveURL(/\/map\?status=planned$/);
    const list = page.getByRole("complementary", { name: "Projects on the map" });
    await expect(list.getByRole("listitem")).toHaveCount(2);
    const map = page.getByRole("region", { name: "Map of projects" });
    const [listBox, mapBox] = await Promise.all([list.boundingBox(), map.boundingBox()]);
    expect(listBox && mapBox && listBox.x + listBox.width <= mapBox.x + 1).toBe(true);
  });
});

test.describe("project record", () => {
  test("shows facts, status and the tree register", async ({ page }) => {
    await page.goto("/projects/entoto-ridge-native-canopy");
    const facts = page.getByRole("complementary", { name: "Project facts" });
    await expect(facts).toContainText("Addis Ababa");
    await expect(facts).toContainText("Coordinates");
    await expect(page.getByText("Work started")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Trees in this project" })).toBeVisible();
    // The register is a table on wide screens and a list on phones.
    await expect(page.getByText("EGX-T-7JP2KQ").filter({ visible: true })).toHaveCount(1);
  });

  test("a paused project shows its dated status change", async ({ page }) => {
    await page.goto("/projects/rift-valley-faidherbia-parkland");
    await expect(page.getByText("In progress → Paused")).toBeVisible();
    await expect(page.getByText(/deferred to the next main rains/).first()).toBeVisible();
  });

  test("a planned project explains its empty tree register", async ({ page }) => {
    await page.goto("/projects/lake-tana-shoreline-buffer");
    await expect(page.getByText(/Planting is scheduled to begin on 15 Jun 2027/)).toBeVisible();
    await expect(page.getByText("Scheduled start").first()).toBeVisible();
  });

  test("the project links to its place on the project map", async ({ page }) => {
    await page.goto("/projects/konso-terrace-moringa-belt");
    await page.getByRole("link", { name: /See it on the project map/ }).click();
    await expect(page).toHaveURL(/\/map\?region=South\+Ethiopia$/);
    await expect(page.getByRole("region", { name: "Map of projects" })).toBeVisible();
  });

  test("related projects link to other records", async ({ page }) => {
    await page.goto("/projects/konso-terrace-moringa-belt");
    const related = page.getByRole("region", { name: "Related projects" });
    await expect(related.getByRole("article")).toHaveCount(3);
    await expect(related).not.toContainText("Konso Terrace Moringa Belt");
  });

  test("the breadcrumb returns to the directory", async ({ page }) => {
    await page.goto("/projects/dire-dawa-schoolyard-greening");
    await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link").click();
    await expect(page).toHaveURL(/\/projects$/);
  });

  for (const slug of ["no-such-project", "Bad_Slug!", "x".repeat(200)]) {
    test(`unknown address /projects/${slug.slice(0, 20)} returns 404`, async ({ page }) => {
      const response = await page.goto(`/projects/${encodeURIComponent(slug)}`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { name: "This page is off the map." })).toBeVisible();
    });
  }
});
