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
  test("the hero omits its project, tree and monitoring quick links", async ({ page }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: "Environmental progress, made visible." });
    await expect(
      hero.getByRole("link", {
        name: /Explore project locations|Identify trees through QR tags|Follow their progress through real monitoring records/,
      }),
    ).toHaveCount(0);
  });

  test("a marker on the hero map previews and opens its project", async ({ page }) => {
    await page.goto("/");
    const markers = page.getByRole("list", { name: "Projects on the map" });
    await expect(markers.getByRole("button")).toHaveCount(9);
    const marker = markers.getByRole("button", { name: /Lake Tana Shoreline Buffer/ });
    await marker.click();
    await expect(marker).toHaveAttribute("aria-pressed", "true");
    const card = page.getByRole("article", {
      name: "Lake Tana Shoreline Buffer, selected on the map",
    });
    await expect(card).toContainText("Southern shore near Bahir Dar");
    await card.getByRole("button", { name: "Close project card" }).click();
    await expect(card).toBeHidden();
    await expect(marker).toHaveAttribute("aria-pressed", "false");
    await expect(marker).toBeFocused();
    await marker.click();
    await page.getByRole("link", { name: "View project" }).click();
    await expect(page).toHaveURL(/\/projects\/lake-tana-shoreline-buffer$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lake Tana Shoreline Buffer");
  });

  test("the hero atlas tours projects until the visitor selects one", async ({ page }) => {
    await page.goto("/");
    const markers = page.getByRole("list", { name: "Projects on the map" });
    const touring = markers.locator('button[data-tour="true"]');
    await expect(touring).toHaveCount(1);
    const first = await touring.getAttribute("aria-label");
    if (!first) throw new Error("The toured marker has no accessible label.");
    await expect(touring).not.toHaveAttribute("aria-label", first, { timeout: 8000 });
    await expect(page.getByRole("article", { name: /selected on the map/ })).toHaveCount(0);

    const lakeTana = markers.getByRole("button", { name: /Lake Tana Shoreline Buffer/ });
    await lakeTana.click();
    await expect(lakeTana).toHaveAttribute("aria-pressed", "true");
    await expect(touring).toHaveCount(0);
    await page.waitForTimeout(3500);
    await expect(lakeTana).toHaveAttribute("aria-pressed", "true");
  });

  test("the tree section shows a scannable tag for its tree", async ({ page }) => {
    await page.goto("/");
    const section = page.getByRole("region", { name: "Give every tree a record." });
    await expect(
      section.getByRole("img", { name: "QR code that opens the profile of tree EGX-T-W4NZ2A" }),
    ).toBeVisible();
    await section.getByRole("link", { name: /Open this tree.s profile/ }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-W4NZ2A$/);
  });

  test("a typed tag ID finds its tree", async ({ page }) => {
    await page.goto("/");
    const section = page.getByRole("region", { name: "Give every tree a record." });
    await section.getByLabel("Holding a tree tag?").fill("egx-t-w4nz2a");
    await section.getByRole("button", { name: "Find the tree" }).click();
    await expect(page).toHaveURL(/\/trees\?q=egx-t-w4nz2a$/);
    await expect(page.getByRole("link", { name: /Cordia africana/ }).first()).toBeVisible();
  });

  test("the tree record excerpt comes from the database", async ({ page }) => {
    await page.goto("/");
    const record = page.getByRole("article", { name: /Cordia africana/ });
    await expect(record).toContainText("EGX-T-W4NZ2A");
    await expect(record).toContainText("Planted by");
    await expect(record.getByRole("listitem").first()).toBeVisible();
  });

  test("the record ledger and the three record layers come from the database", async ({ page }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: "Environmental progress, made visible." });
    await expect(hero.getByText("trees with a QR tag")).toBeVisible();
    await expect(hero).toContainText("11");
    const layers = page
      .getByRole("region", { name: "Progress you can follow." })
      .getByRole("listitem");
    await expect(layers).toHaveCount(3);
    await expect(layers.nth(0)).toContainText("Sidama Shade-Coffee Agroforestry");
    await expect(layers.nth(1)).toContainText("EGX-T-W4NZ2A");
    await expect(layers.nth(2)).toContainText("5 Oct 2026");
  });

  test("a stage link opens the directory filtered by stage", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /^1 paused/i }).click();
    await expect(page).toHaveURL(/\/projects\?status=paused$/);
  });

  test("a category tile opens the directory already filtered", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "By kind of work" })
      .getByRole("link", { name: /^Agroforestry/ })
      .click();
    await expect(page).toHaveURL(/\/projects\?category=agroforestry$/);
    await expect(status(page)).toHaveText("3 of 9 projects match");
    await expect(page.getByRole("button", { name: /Category.*Agroforestry/ })).toBeVisible();
  });
});

test.describe("home page closing panel", () => {
  test("the closing section leads to the About page", async ({ page }) => {
    await page.goto("/");
    const section = page.getByRole("region", { name: "What makes E-GOX different." });
    await expect(section.getByRole("listitem")).toHaveCount(4);
    await section.getByRole("link", { name: "Discover how E-GOX works" }).click();
    await expect(page).toHaveURL(/\/about$/);
  });

  test("the assistant ignores questions that are not its own examples", async ({ page }) => {
    await page.goto("/assistant?q=Tell%20me%20something%20else");
    await expect(page.getByRole("heading", { level: 1, name: "Ask the record." })).toBeVisible();
    await expect(page).toHaveURL(/\?q=/);
    await expect(page.getByRole("navigation", { name: "Example questions" })).toBeVisible();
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

  test("the status key never covers the map credit", async ({ page, isMobile }) => {
    test.skip(isMobile, "The status key is shown on wide screens");
    await page.goto("/projects");
    const map = page.getByRole("region", { name: "Map of projects" });
    const key = map.getByRole("list", { name: "Status key" });
    const credit = map.locator(".maplibregl-ctrl-attrib");
    await expect(key).toBeVisible();
    await expect(credit).toBeVisible({ timeout: 15_000 });
    const [a, b] = await Promise.all([key.boundingBox(), credit.boundingBox()]);
    expect(a && b).toBeTruthy();
    const overlap =
      a!.x < b!.x + b!.width &&
      b!.x < a!.x + a!.width &&
      a!.y < b!.y + b!.height &&
      b!.y < a!.y + a!.height;
    expect(overlap).toBe(false);
  });

  test("on phones the map page's list button never covers the map credit", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "The floating list button is shown on phones");
    await page.goto("/map");
    const credit = page.locator(".maplibregl-ctrl-attrib");
    const button = page.getByRole("link", { name: "Show list" });
    await expect(credit).toBeVisible({ timeout: 15_000 });
    await expect(button).toBeVisible();
    const [a, b] = await Promise.all([button.boundingBox(), credit.boundingBox()]);
    expect(a && b).toBeTruthy();
    expect(a!.y >= b!.y + b!.height || b!.y >= a!.y + a!.height).toBe(true);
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
    await expect(page.locator("main header")).toContainText("Addis Ababa");
    const facts = page.getByRole("complementary", { name: "Project facts" });
    // Condition counts come from the register: one healthy, one needing attention, one establishing.
    await expect(facts.getByRole("listitem")).toHaveCount(3);
    await expect(facts).toContainText("Record updated");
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

test.describe("motion", () => {
  test("sections below the fold rise in once, then let go", async ({ page }) => {
    await page.goto("/");
    const featured = page.locator("ul.reveal-stagger").first();
    await expect(featured).toHaveAttribute("data-inview", "waiting");
    await featured.scrollIntoViewIfNeeded();
    await expect(featured).toHaveAttribute("data-inview", /^(in|done)$/);
    await expect(featured).toHaveAttribute("data-inview", "done", { timeout: 5_000 });
    await expect(featured.locator("> li").first()).toHaveCSS("opacity", "1");
  });

  test("with reduced motion nothing is held back", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const featured = page.locator("ul.reveal-stagger").first();
    await expect(featured).not.toHaveAttribute("data-inview", /./);
    await expect(featured.locator("> li").first()).toHaveCSS("opacity", "1");
  });
});
