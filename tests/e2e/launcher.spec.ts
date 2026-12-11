import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * The floating assistant launcher: a compact panel onto the same assistant as
 * /assistant (same endpoint, same answer components), with a hand-over that
 * stays in the browser tab.
 */

const launcher = (page: import("@playwright/test").Page) =>
  page.getByRole("button", { name: /opens the climate assistant/ });

test.describe("assistant launcher", () => {
  test("on phones, floating buttons step aside while reading down and return on scroll up", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Phones only: wide screens keep the launcher in its corner");
    await page.goto("/projects");
    const switcher = page.getByRole("link", { name: "Show map" });
    await expect(launcher(page)).toHaveAttribute("data-docked", "shown");
    await page.evaluate(() => window.scrollTo(0, 900));
    await expect(launcher(page)).toHaveAttribute("data-docked", "hidden");
    await expect(switcher).toHaveAttribute("data-docked", "hidden");
    await expect(launcher(page)).toHaveCSS("opacity", "0");
    await page.evaluate(() => window.scrollTo(0, 500));
    await expect(launcher(page)).toHaveAttribute("data-docked", "shown");
    await expect(switcher).toHaveAttribute("data-docked", "shown");
  });

  test("opens from the keyboard, focuses the question, and closes with Escape", async ({
    page,
  }) => {
    await page.goto("/trees");
    await launcher(page).focus();
    await page.keyboard.press("Enter");
    const panel = page.getByRole("dialog", { name: "Ask the record." });
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("textbox", { name: "Your question" })).toBeFocused();
    await expect(panel.getByRole("button", { name: "Which trees need attention?" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(launcher(page)).toBeFocused();
  });

  test("answers through the same assistant and keeps the panel on screen", async ({ page }) => {
    await page.goto("/");
    await launcher(page).click();
    const panel = page.getByRole("dialog", { name: "Ask the record." });
    await panel.getByRole("button", { name: "Which trees need attention?" }).click();
    const entry = panel.getByRole("article", { name: "Which trees need attention?" });
    await expect(entry.getByText("Matching passages · not AI-written")).toBeVisible();
    await expect(
      entry.getByRole("list", { name: "Sources" }).getByRole("link").first(),
    ).toBeVisible();

    // The whole panel, including the hand-over action, fits the viewport.
    const box = await panel.boundingBox();
    const viewport = page.viewportSize();
    expect(box && viewport && box.y >= 0 && box.y + box.height <= viewport.height + 1).toBe(true);
    await expect(
      panel.getByRole("button", { name: /Continue in the Climate Assistant/ }),
    ).toBeInViewport();

    const results = await new AxeBuilder({ page }).include("[role=dialog]").analyze();
    expect(results.violations).toEqual([]);
  });

  test("shows AI answers with the shared state label and citations", async ({ page }) => {
    await page.route("**/api/assistant", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({
            json: {
              state: "generated",
              question: "What is agroforestry?",
              claims: [
                { text: "Agroforestry integrates trees with crops and livestock.", cites: [1] },
              ],
              uncertainty: null,
              passages: [
                {
                  n: 1,
                  text: "FAO describes agroforestry…",
                  source: {
                    id: "publication:fao-agroforestry",
                    kind: "publication",
                    title: "Agroforestry",
                    publisher: "FAO",
                    section: "What agroforestry is",
                    href: null,
                    url: "https://www.fao.org/agroforestry/en/",
                  },
                },
              ],
              provider: { name: "Gemini", model: "gemini-3.5-flash-lite" },
            },
          })
        : route.fulfill({ json: { provider: { name: "Gemini", model: "gemini-3.5-flash-lite" } } }),
    );
    await page.goto("/about");
    await launcher(page).click();
    const panel = page.getByRole("dialog", { name: "Ask the record." });
    await expect(panel.getByText(/sent to Google's Gemini API/)).toBeVisible();
    const box = panel.getByRole("textbox", { name: "Your question" });
    await box.fill("What is agroforestry?");
    await box.press("Enter");
    await expect(panel.getByText("AI answer · Gemini", { exact: true })).toBeVisible();
    await panel.getByRole("button", { name: "Source 1" }).click();
    await expect(panel.locator("[id$='-source-1']")).toBeFocused();
  });

  test("continues the conversation on /assistant without sending it to the server", async ({
    page,
  }) => {
    await page.goto("/projects");
    await launcher(page).click();
    const panel = page.getByRole("dialog", { name: "Ask the record." });
    await panel.getByRole("button", { name: "Which trees need attention?" }).click();
    await expect(panel.getByText("Matching passages · not AI-written")).toBeVisible();

    const posts: string[] = [];
    page.on("request", (r) => {
      if (r.method() === "POST") posts.push(r.url());
    });
    await panel.getByRole("button", { name: /Continue in the Climate Assistant/ }).click();
    await expect(page).toHaveURL(/\/assistant$/);
    const entry = page.getByRole("article", { name: "Which trees need attention?" });
    await expect(entry.getByText("Matching passages · not AI-written")).toBeVisible();
    expect(posts.filter((url) => url.includes("/api/assistant"))).toEqual([]);
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);

    // A reload starts fresh: nothing was stored anywhere.
    await page.reload();
    await expect(page.getByRole("article")).toHaveCount(0);
  });

  test("stays off the full assistant, the map, print tags and printouts", async ({ page }) => {
    for (const path of ["/assistant", "/map", "/trees/EGX-T-W4NZ2A/tag"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeAttached();
      await expect(launcher(page)).toHaveCount(0);
    }
    await page.goto("/trees/EGX-T-W4NZ2A");
    await expect(launcher(page)).toBeVisible();
    await page.emulateMedia({ media: "print" });
    await expect(launcher(page)).toBeHidden();
  });

  test("animates the panel when motion is allowed", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await launcher(page).click();
    const panel = page.getByRole("dialog", { name: "Ask the record." });
    expect(await panel.evaluate((el) => getComputedStyle(el).animationName)).toMatch(
      /^(panel-in|sheet-in)$/,
    );
  });

  test("opens without motion when reduced motion is preferred", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(launcher(page)).toBeVisible();
    await expect(launcher(page)).toHaveCSS("animation-name", "none");
    await launcher(page).click();
    const panel = page.getByRole("dialog", { name: "Ask the record." });
    await expect(panel).toBeVisible();
    expect(await panel.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  });
});
