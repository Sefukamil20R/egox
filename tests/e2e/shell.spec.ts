import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PUBLIC_PAGES = [
  "/",
  "/projects",
  "/projects?category=agroforestry&status=in_progress",
  "/projects?q=no-such-place",
  "/projects?view=list",
  "/map",
  "/map?region=Sidama",
  "/trees",
  "/trees?status=needs_attention",
  "/trees?q=cordia&region=Sidama",
  "/trees/EGX-T-W4NZ2A",
  "/trees/EGX-T-W4NZ2A/tag",
  "/projects/entoto-ridge-native-canopy",
  "/projects/lake-tana-shoreline-buffer",
  "/about",
  "/assistant",
] as const;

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
      expect(errors).toEqual([]);
    });

    test(`${path} has no automatically detectable accessibility violations`, async ({ page }) => {
      // Entrance animations fade content in; audit the settled page.
      await page.emulateMedia({ reducedMotion: "reduce" });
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
      // Sections clip their overflow, so also check that no heading or
      // paragraph runs past the viewport (it would be cut off, not scrollable).
      const clipped = await page.evaluate(() =>
        [...document.querySelectorAll("main h1, main h2, main p")]
          .filter((element) => element.getBoundingClientRect().right > window.innerWidth + 1)
          .map((element) => element.textContent?.slice(0, 40)),
      );
      expect(clipped).toEqual([]);
    });
  }

  test("unknown addresses return a designed 404 page", async ({ page }) => {
    const response = await page.goto("/projects/no-such-project");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "This page is off the map." })).toBeVisible();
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

  test("security headers are sent", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["strict-transport-security"]).toBe("max-age=63072000; includeSubDomains");
    const csp = headers["content-security-policy"] ?? "";
    for (const directive of [
      "default-src 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ]) {
      expect(csp).toContain(directive);
    }
    // The production build never allows eval.
    expect(csp).not.toContain("unsafe-eval");
  });
});

test.describe("navigation", () => {
  test("desktop navigation marks the current section", async ({ page, isMobile }) => {
    test.skip(isMobile, "Desktop navigation is hidden on mobile");
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await nav.getByRole("link", { name: "About" }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(nav.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Projects" })).not.toHaveAttribute("aria-current");
    // A project record sits within the Projects section.
    await page.goto("/projects/entoto-ridge-native-canopy");
    await expect(nav.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("mobile menu opens, closes with Escape and returns focus", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The menu button only exists on mobile");
    await page.goto("/");
    const button = page.getByRole("button", { name: "Menu" });
    await button.click();
    await expect(page.getByRole("button", { name: "Close", exact: true })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    const menu = page.getByRole("navigation", { name: "Main" });
    await expect(menu.getByRole("link", { name: /About/ })).toBeVisible();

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
      .getByRole("link", { name: /About/ })
      .click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole("button", { name: "Menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});

test.describe("footer", () => {
  test("carries the copyright line and links each destination once", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText(`© ${new Date().getFullYear()} E-GOX. All rights reserved.`);
    const hrefs = await footer
      .getByRole("link")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
    expect(hrefs.filter((href) => /^https?:/.test(href))).toEqual([]);
    const pages = hrefs.map((href) => href.split("#")[0]);
    expect(new Set(pages).size).toBe(pages.length);
    await footer.getByRole("link", { name: "Trees" }).click();
    await expect(page).toHaveURL(/\/trees$/);
  });
});

test.describe("product language", () => {
  test("no page presents itself as a demo, prototype or unfinished section", async ({ page }) => {
    // Visits every public page in turn, so it needs longer than one page.
    test.setTimeout(120_000);
    for (const path of PUBLIC_PAGES) {
      await page.goto(path);
      const text = await page.locator("body").innerText();
      expect(text, path).not.toMatch(/prototype|demo|built in phase|coming soon|lorem/i);
    }
  });
});

test.describe("about page", () => {
  test("answers common questions in an accordion that works from the keyboard", async ({
    page,
  }) => {
    await page.goto("/about#faq");
    const question = page.getByText("Are E-GOX records independently verified?");
    await question.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/not an audit or a certification/)).toBeVisible();
  });
});

test.describe("search and sharing", () => {
  test("the sitemap lists every page, project and tree, and robots points to it", async ({
    request,
  }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/projects/sidama-shade-coffee-agroforestry</loc>");
    expect(sitemap).toContain("/trees/EGX-T-W4NZ2A</loc>");
    expect(sitemap).not.toContain("/admin");
    expect(await (await request.get("/robots.txt")).text()).toMatch(/Sitemap: .*\/sitemap\.xml/);
  });

  test("a tree page has its own title, canonical address and preview image", async ({
    page,
    request,
  }) => {
    await page.goto("/trees/EGX-T-W4NZ2A");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      "Cordia africana · EGX-T-W4NZ2A · E-GOX",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/trees\/EGX-T-W4NZ2A$/,
    );
    const image = await page.locator('meta[property="og:image"]').getAttribute("content");
    const response = await request.get(image!);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
  });
});

test.describe("page changes", () => {
  test("a link clicked deep in a page opens the next page at its top", async ({ page }) => {
    await page.goto("/");
    const cta = page.getByRole("link", { name: "Discover how E-GOX works" });
    await cta.scrollIntoViewIfNeeded();
    await cta.click();
    await expect(page).toHaveURL(/\/about$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("an anchor link still goes to its section", async ({ page }) => {
    await page.goto("/about");
    await page
      .getByRole("navigation", { name: "On this page" })
      .getByRole("link", { name: "Questions" })
      .click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  });
});
