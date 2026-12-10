import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Climate assistant journeys. The e2e server runs without a Gemini key, so real
 * requests exercise search-only mode against the seeded records. The AI-written
 * state is tested by answering /api/assistant in the browser with a fixed
 * response, so no test ever calls Google.
 */

const generated = {
  state: "generated",
  question: "How is tree EGX-T-W4NZ2A doing?",
  claims: [
    { text: "The Cordia africana EGX-T-W4NZ2A was healthy at its latest visit.", cites: [1] },
    { text: "Healthy means it was growing well when last observed.", cites: [1, 2] },
  ],
  uncertainty: "The sources do not say how tall it will grow.",
  passages: [
    {
      n: 1,
      text: "Tree EGX-T-W4NZ2A is a Cordia africana…",
      source: {
        id: "tree:EGX-T-W4NZ2A",
        kind: "tree",
        title: "Cordia africana · EGX-T-W4NZ2A",
        publisher: "E-GOX tree record",
        section: "Healthy · Coffee smallholding near Aleta Wondo",
        href: "/trees/EGX-T-W4NZ2A",
        url: null,
      },
    },
    {
      n: 2,
      text: "FAO describes agroforestry…",
      source: {
        id: "publication:fao-agroforestry",
        kind: "publication",
        title: "Agroforestry",
        publisher: "Food and Agriculture Organization of the United Nations (FAO)",
        section: "What agroforestry is",
        href: null,
        url: "https://www.fao.org/agroforestry/en/",
      },
    },
  ],
  provider: { name: "Gemini", model: "gemini-2.5-flash-lite" },
};

test.describe("climate assistant", () => {
  test("is in the main navigation and explains where questions go", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    if (await nav.isVisible()) {
      await nav.getByRole("link", { name: "Assistant" }).click();
    } else {
      await page.goto("/assistant");
    }
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Ask the record.");
    await expect(page.getByText(/aren't sent to any AI service/).first()).toBeVisible();
    await expect(page.getByText("AI writing is off")).toBeVisible();
  });

  test("without AI, shows matching passages word for word, labelled as not AI-written", async ({
    page,
  }) => {
    await page.goto("/assistant");
    await page.getByRole("button", { name: "Which trees need attention?" }).click();
    const entry = page.getByRole("article", { name: "Which trees need attention?" });
    await expect(entry.getByText("Matching passages · not AI-written")).toBeVisible();
    await expect(entry.getByText("AI answers are switched off on this site.")).toBeVisible();
    await expect(entry.getByText(/^AI answer ·/)).toHaveCount(0);
    await expect(entry.getByRole("blockquote").first()).toContainText("Tree EGX-T-H4G9WX");

    const sources = entry.getByRole("list", { name: "Sources" });
    await sources.getByRole("link", { name: /EGX-T-H4G9WX/ }).click();
    await expect(page).toHaveURL(/\/trees\/EGX-T-H4G9WX$/);
  });

  test("says when the knowledge base has no reliable answer", async ({ page }) => {
    await page.goto("/assistant");
    const box = page.getByRole("textbox", { name: "Your question" });
    await box.fill("Who won the football world cup?");
    await box.press("Enter");
    const entry = page.getByRole("article", { name: "Who won the football world cup?" });
    await expect(entry.getByText("No reliable answer")).toBeVisible();
    await expect(entry.getByText(/doesn't cover this/)).toBeVisible();
    await expect(entry.getByRole("list", { name: "Sources" })).toHaveCount(0);

    // A suggested question is answerable, and the follow-up box stays available.
    await entry.getByRole("button", { name: "Which trees need attention?" }).click();
    await expect(
      page
        .getByRole("article", { name: "Which trees need attention?" })
        .getByText(/not AI-written/),
    ).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your question" })).toBeVisible();
  });

  test("shows an AI answer claim by claim, with citations that point to their sources", async ({
    page,
  }) => {
    await page.route("**/api/assistant", (route) => route.fulfill({ json: generated }));
    await page.goto("/assistant");
    await page.getByRole("button", { name: "How is tree EGX-T-W4NZ2A doing?" }).click();
    const entry = page.getByRole("article", { name: "How is tree EGX-T-W4NZ2A doing?" });
    await expect(entry.getByText("AI answer · Gemini")).toBeVisible();
    await expect(entry.getByText("Not settled by the sources")).toBeVisible();

    await entry.getByRole("button", { name: "Source 2" }).click();
    await expect(page.locator("[id$='-source-2']")).toBeFocused();

    const publication = entry.getByRole("link", { name: /Agroforestry/ });
    await expect(publication).toHaveAttribute("href", "https://www.fao.org/agroforestry/en/");
    await expect(publication).toHaveAttribute("target", "_blank");
    await expect(publication).toHaveAttribute("rel", /noopener/);
    // Long raw URLs are never printed in the conversation.
    await expect(entry.getByText("https://www.fao.org", { exact: false })).toHaveCount(0);

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });

  test("explains rate limits and lets the visitor try again", async ({ page }) => {
    let calls = 0;
    await page.route("**/api/assistant", (route) => {
      calls += 1;
      return calls === 1
        ? route.fulfill({
            status: 429,
            json: { error: "That's a lot of questions at once.", retryAfter: 20 },
          })
        : route.continue();
    });
    await page.goto("/assistant");
    await page.getByRole("button", { name: "What does a paused project mean?" }).click();
    const entry = page.getByRole("article", { name: "What does a paused project mean?" });
    await expect(entry.getByText(/Try again in 20 seconds/)).toBeVisible();
    await entry.getByRole("button", { name: "Try again" }).click();
    await expect(entry.getByText("Matching passages · not AI-written")).toBeVisible();
  });

  test("the API refuses requests from other sites", async ({ request }) => {
    const response = await request.post("/api/assistant", {
      data: { question: "What is agroforestry?" },
      headers: { origin: "https://evil.example" },
    });
    expect(response.status()).toBe(403);
  });

  test("the About page lists every source with its publisher", async ({ page }) => {
    await page.goto("/about#knowledge");
    const section = page.getByRole("region", { name: "What the assistant knows." });
    await expect(section.getByRole("link", { name: /Summary for Policymakers/ })).toHaveAttribute(
      "href",
      "https://www.ipcc.ch/report/ar6/syr/summary-for-policymakers/",
    );
    await expect(section).toContainText("World Bank Climate Change Knowledge Portal");
    await expect(section).toContainText("Caring for young trees");
  });
});
