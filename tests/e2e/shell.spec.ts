import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PUBLIC_PAGES = ["/", "/projects", "/map", "/trees", "/assistant", "/about"] as const;

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.describe("application shell", () => {
  for (const path of PUBLIC_PAGES) {
    test(`${path} renders the shell, a heading and no console errors`, async ({ page }) => {
      const errors = collectErrors(page);
      const response = await page.goto(path);

      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByRole("contentinfo")).toBeVisible();
      // The provenance notice is on every page.
      await expect(page.getByText("Prototype.", { exact: true })).toBeVisible();
      expect(errors).toEqual([]);
    });

    test(`${path} has no automatically detectable accessibility violations`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    });

    test(`${path} has no horizontal overflow at 360px`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }

  test("unknown addresses return a designed 404 page", async ({ page }) => {
    const response = await page.goto("/trees/EGX-T-000000/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "There is no record at this address." }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Browse projects" })).toBeVisible();
  });

  test("the development design-system page is not served in production", async ({ page }) => {
    const response = await page.goto("/design-system");
    expect(response?.status()).toBe(404);
  });

  test("the skip link is the first focusable element and targets the main content", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Keyboard navigation is tested on desktop");
    await page.goto("/about");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toHaveAttribute("href", "#main");
  });

  test("baseline security headers are sent", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
  });
});

test.describe("navigation", () => {
  test("desktop navigation marks the current section", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop navigation is hidden on mobile");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "Map" }).click();
    await expect(page).toHaveURL(/\/map$/);
    await expect(nav.getByRole("link", { name: "Map" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Projects" })).not.toHaveAttribute("aria-current");
  });

  test("mobile menu opens, closes with Escape and returns focus", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The menu button only exists on mobile");
    await page.goto("/");
    const button = page.getByRole("button", { name: "Menu" });
    await button.click();
    await expect(page.getByRole("button", { name: "Close" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu.getByRole("link", { name: /Trees/ })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    const menuButton = page.getByRole("button", { name: "Menu" });
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menuButton).toBeFocused();
  });

  test("choosing a mobile menu link navigates and closes the menu", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The menu button only exists on mobile");
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: /Assistant/ })
      .click();
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByRole("button", { name: "Menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});

test.describe("data connection", () => {
  test("the home page map is drawn from the seeded project records", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("9 sample projects in 7 regions.")).toBeVisible();
    const map = page.getByRole("img", { name: /9 approximate sample project locations/ });
    await expect(map).toBeVisible();
  });

  test("illustrative tags link to the explanation of sample data", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Illustrative", exact: true }).click();
    await expect(page).toHaveURL(/\/about#illustrative-data$/);
    await expect(page.getByRole("heading", { name: "Illustrative data" })).toBeVisible();
  });
});
