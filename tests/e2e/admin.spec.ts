/**
 * The management dashboard, end to end, against its own server and database
 * (see playwright.config.ts). Covers access control, the session cookie, the
 * overview, project and tree workflows, the tree-status rule, stale-edit
 * protection, server-side location checks, and that every change reaches the
 * public pages. Runs on desktop and on a phone viewport.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import {
  daysAgo,
  E2E_ADMIN_PASSCODE,
  signIn,
  useOwnClientAddress,
  accountAction,
  choose,
} from "../support/admin";

test.beforeEach(async ({ context }, testInfo) => {
  await useOwnClientAddress(context, testInfo);
});

/** A suffix that keeps records created by this run and project apart from others. */
function runLabel(projectName: string) {
  return `${projectName === "admin-mobile" ? "M" : "D"}${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test.describe("access", () => {
  test("sends visitors without a session to sign-in", async ({ page }) => {
    for (const path of [
      "/admin",
      "/admin/projects",
      "/admin/projects/new",
      "/admin/trees",
      "/admin/trees/new",
      "/admin/trees/EGX-T-W4NZ2A",
      "/admin/assistant",
    ]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(/\/admin\/login$/);
    }
    await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("keeps management pages out of search engines and caches", async ({ request }) => {
    const login = await request.get("/admin/login");
    expect(login.headers()["x-robots-tag"]).toContain("noindex");
    expect(login.headers()["cache-control"]).toContain("no-store");
    expect(await login.text()).toContain('content="noindex, nofollow');
    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toContain("Disallow: /admin");
  });

  test("refuses a wrong passcode and limits repeated attempts", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "admin-desktop", "One run covers the shared limit.");
    await page.goto("/admin/login");
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await page.getByLabel("Passcode", { exact: true }).fill(`wrong-passcode-${attempt}`);
      // Wait for each attempt to reach the server; the message text repeats.
      await Promise.all([
        page.waitForResponse((r) => r.request().method() === "POST"),
        page.getByRole("button", { name: "Sign in" }).click(),
      ]);
      // (Next.js also renders an empty role="alert" route announcer.)
      await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toHaveText(
        "That passcode is not correct.",
      );
      // The form remounts after each response; type into the new, empty field.
      await expect(page.getByLabel("Passcode", { exact: true })).toHaveValue("");
    }
    // The sixth attempt is refused before the passcode is checked, even when it is right.
    await page.getByLabel("Passcode", { exact: true }).fill(E2E_ADMIN_PASSCODE);
    await Promise.all([
      page.waitForResponse((r) => r.request().method() === "POST"),
      page.getByRole("button", { name: "Sign in" }).click(),
    ]);
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText(
      "Too many sign-in attempts",
    );
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("uses a host-only, HttpOnly, Secure, strict session cookie and ends it on sign-out", async ({
    page,
    context,
  }) => {
    await signIn(page);
    const cookie = (await context.cookies()).find((c) => c.name === "__Host-egox_admin");
    expect(cookie).toMatchObject({ httpOnly: true, secure: true, sameSite: "Strict", path: "/" });
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/);
    // Absolute 30-day expiry, set at sign-in.
    const days = ((cookie?.expires ?? 0) * 1000 - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(29.9);
    expect(days).toBeLessThanOrEqual(30);

    await accountAction(page, "Sign out");
    await expect(page).toHaveURL(/\/admin\/login\?signed-out=1$/);
    await expect(page.getByRole("status")).toHaveText("You have signed out.");

    // The old token no longer works: the session was deleted on the server.
    await context.addCookies([cookie!]);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);

    // Neither does a made-up one.
    await context.addCookies([{ ...cookie!, value: "x".repeat(43) }]);
    await page.goto("/admin/trees");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });
});

test.describe("dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("overview shows counted figures, follow-up work and recent activity", async ({ page }) => {
    await expect(page.getByRole("list", { name: "Projects by status" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Trees by status" })).toBeVisible();
    const attention = page.getByRole("region", { name: "Needs attention" });
    // A sample tree with a reported problem links straight to recording a visit.
    const row = attention.getByRole("link", { name: /EGX-T-F8DH4P/ });
    await expect(row).toContainText("Record a visit");
    await expect(page.getByRole("region", { name: "Recent monitoring" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Status history" })).toBeVisible();

    await row.click();
    await expect(page).toHaveURL(/\/admin\/trees\/EGX-T-F8DH4P#visit$/);
    await expect(page.getByRole("form", { name: "Record a visit" })).toBeVisible();
  });

  test("every page is accessible and fits a narrow screen", async ({ page }) => {
    // Nine axe scans in one signed-in session (one test per page would cost a
    // sign-in each, against the site-wide sign-in limit).
    test.setTimeout(120_000);
    const pages = [
      "/admin",
      "/admin/projects",
      "/admin/projects?status=paused&q=a",
      "/admin/projects/new",
      "/admin/projects/entoto-ridge-native-canopy",
      "/admin/trees",
      "/admin/trees/new",
      "/admin/trees/EGX-T-7JP2KQ",
      "/admin/assistant",
    ];
    for (const path of pages) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoAxeViolations(page);
      await expectNoHorizontalOverflow(page);
    }
    // The visit editor, reached from a tree's history.
    await page.goto("/admin/trees/EGX-T-7JP2KQ");
    await page.getByRole("link", { name: "Edit visit" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: /^Visit on / })).toBeVisible();
    await expectNoAxeViolations(page);
    await expectNoHorizontalOverflow(page);
  });

  test("shows the assistant's state, allowance and knowledge base, never its key", async ({
    page,
  }) => {
    await page
      .getByRole("link", { name: "Assistant", exact: true })
      .filter({ visible: true })
      .first()
      .click();
    await expect(page).toHaveURL(/\/admin\/assistant$/);
    await expect(page.getByText("AI answers are off", { exact: true })).toBeVisible();
    await expect(page.getByText("GEMINI_API_KEY is not set")).toBeVisible();
    await expect(page.getByRole("meter", { name: "Gemini calls today" })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    const documents = page.getByRole("table", { name: "Knowledge base documents" });
    await expect(documents.locator("tbody tr")).toHaveCount(6);
    await expect(documents).toContainText("Food and Agriculture Organization");
  });

  test("filters the record lists", async ({ page }) => {
    await page.goto("/admin/trees");
    await page.getByRole("searchbox", { name: "Search" }).fill("Faidherbia");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page).toHaveURL(/q=Faidherbia/);
    await expect(page.getByRole("rowheader")).toHaveCount(1);
    await expect(page.getByText(/^1 of \d+ trees$/)).toBeVisible();
    await page.getByRole("link", { name: "Clear" }).click();
    await expect(page.getByText(/^\d+ trees$/)).toBeVisible();
  });

  test("keeps a new project as a draft until it is published, with its trees", async ({
    page,
  }, testInfo) => {
    const name = `Gondar Draft Nursery ${runLabel(testInfo.project.name)}`;
    await page.goto("/admin/projects/new");
    const form = page.getByRole("form", { name: "New project" });
    await form.getByLabel("Name").fill(name);
    await form
      .getByLabel("Summary")
      .fill("A nursery raising native seedlings for the Gondar area.");
    await form
      .getByLabel("Description")
      .fill(
        "A community nursery raises native seedlings for school and roadside planting near Gondar.",
      );
    await choose(form, "Category", "Reforestation");
    await choose(form, "Region", "Amhara");
    await form.getByLabel("Locality").fill("Gondar");
    await form.getByLabel("Latitude").fill("12.6");
    await form.getByLabel("Longitude").fill("37.47");
    await form.getByLabel("Keep as a draft").check();
    await form.getByRole("button", { name: "Create project" }).click();
    await expect(page).toHaveURL(/\/admin\/projects\/gondar-draft-nursery-[a-z0-9]+\?created=1$/);
    const slug = new URL(page.url()).pathname.split("/").pop()!;
    await expect(page.getByText("Draft: not on the public site")).toBeVisible();

    // Not on the public site: no page, not in the directory, not in the sitemap.
    expect((await page.request.get(`/projects/${slug}`)).status()).toBe(404);
    expect(await (await page.request.get("/projects")).text()).not.toContain(name);
    expect(await (await page.request.get("/sitemap.xml")).text()).not.toContain(slug);

    const visibility = page.getByRole("form", { name: "Project visibility" });
    await visibility.getByRole("button", { name: "Publish project" }).click();
    await expect(visibility.getByRole("button", { name: "Move to draft" })).toBeVisible();
    expect((await page.request.get(`/projects/${slug}`)).status()).toBe(200);

    await visibility.getByRole("button", { name: "Move to draft" }).click();
    await expect(visibility.getByRole("button", { name: "Publish project" })).toBeVisible();
    expect((await page.request.get(`/projects/${slug}`)).status()).toBe(404);
  });

  test("creates a project, checks its location on the server and moves it through its lifecycle", async ({
    page,
  }, testInfo) => {
    const name = `Bale Highlands Seed Network ${runLabel(testInfo.project.name)}`;
    await page.goto("/admin/projects/new");
    const form = page.getByRole("form", { name: "New project" });
    await form.getByLabel("Name").fill(name);
    await form
      .getByLabel("Summary")
      .fill("Native seed collection and nurseries for Bale highland planting groups.");
    await form
      .getByLabel("Description")
      .fill(
        "Community nurseries raise native highland seedlings and supply local planting groups across the Bale area.",
      );
    await choose(form, "Category", "Reforestation");
    // Coordinates in Oromia, region given as Sidama: refused, with nothing typed lost.
    await choose(form, "Region", "Sidama");
    await form.getByLabel("Locality").fill("Dinsho");
    await form.getByLabel("Latitude").fill("7.1");
    await form.getByLabel("Longitude").fill("39.78");
    await form.getByRole("button", { name: "Create project" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "not Sidama" })).toContainText(
      "These coordinates are in Oromia, not Sidama.",
    );
    await expect(page.getByRole("form", { name: "New project" }).getByLabel("Name")).toHaveValue(
      name,
    );

    await choose(page.getByRole("form", { name: "New project" }), "Region", "Oromia");
    await page
      .getByRole("form", { name: "New project" })
      .getByRole("button", { name: "Create project" })
      .click();
    await expect(page).toHaveURL(
      /\/admin\/projects\/bale-highlands-seed-network-[a-z0-9]+\?created=1$/,
    );
    await expect(page.getByRole("status").filter({ hasText: "was created" })).toBeVisible();
    const slug = new URL(page.url()).pathname.split("/").pop()!;

    const status = page.getByRole("form", { name: "Change project status" });
    await choose(status, "New status", "In progress");
    await status.getByLabel("Note").fill("Two community nurseries opened.");
    await status.getByRole("button", { name: "Update status" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Status changed" })).toHaveText(
      "Status changed to In progress.",
    );
    const history = page.getByRole("region", { name: "History", exact: true });
    await expect(history).toContainText("Planned → In progress");
    await expect(history).toContainText("Recorded as Planned");

    // The public site shows the new project and its history at once.
    await page.goto(`/projects/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByText("Planned → In progress")).toBeVisible();
    await expect(page.getByText("Two community nurseries opened.")).toBeVisible();
    await expect(page.getByText("Recorded as Planned")).toBeVisible();
    await page.goto(`/projects?q=${encodeURIComponent(name)}`);
    await expect(page.getByRole("link", { name: new RegExp(name) }).first()).toBeVisible();
  });

  test("registers a tree, follows the latest visit and explains a backdated one", async ({
    page,
  }) => {
    await page.goto("/admin/projects/entoto-ridge-native-canopy");
    await page.getByRole("link", { name: "Register a tree here" }).click();
    const form = page.getByRole("form", { name: "Register a tree" });
    await expect(form.getByRole("combobox", { name: "Project" })).toHaveText(/Entoto/);
    await form.getByLabel("Species").fill("Hagenia abyssinica");
    await form.getByLabel("Common name").fill("Kosso");
    await form.getByLabel("Planting date").fill(daysAgo(200));
    await form.getByLabel("Planted by").fill("Entoto Morning Planters");
    await choose(form, "Region", "Addis Ababa");
    await form.getByLabel("Locality").fill("Upper slope, Entoto hills");
    await form.getByLabel("Latitude").fill("9.09");
    await form.getByLabel("Longitude").fill("38.76");
    await form.getByRole("button", { name: "Register tree" }).click();
    await expect(page).toHaveURL(/\/admin\/trees\/EGX-T-[0-9A-Z]{6}\?created=1$/);
    const publicId = new URL(page.url()).pathname.split("/").pop()!;
    await expect(page.getByRole("link", { name: "QR tag" })).toHaveAttribute(
      "href",
      `/trees/${publicId}/tag`,
    );

    // A visit today is the latest information: the status follows it.
    let visit = page.getByRole("form", { name: "Record a visit" });
    await choose(visit, "Observed condition", "Healthy");
    await visit.getByLabel("What was observed").fill("Firm, new leaves at the crown.");
    await visit.getByLabel("Recorded by").fill("Entoto Morning Planters");
    await visit.getByRole("button", { name: "Record visit" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Visit recorded" })).toHaveText(
      "Visit recorded. The tree's status changed from Planted to Healthy.",
    );

    // An older visit entered late is kept, but never overwrites the newer one.
    visit = page.getByRole("form", { name: "Record a visit" });
    await visit.getByLabel("Visit date").fill(daysAgo(150));
    await choose(visit, "Observed condition", "Needs attention");
    await visit.getByLabel("What was observed").fill("Browsing damage on the lower leaves.");
    await visit.getByLabel("Recorded by").fill("Entoto Morning Planters");
    await visit.getByRole("button", { name: "Record visit" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Visit recorded" })).toContainText(
      "It is dated before the latest visit",
    );
    await expect(page.getByRole("status").filter({ hasText: "Visit recorded" })).toContainText(
      "which stays Healthy",
    );
    const statusSection = page.getByRole("region", { name: "Status", exact: true });
    await expect(statusSection).toContainText("Set by the visit on");

    // A visit in the future is refused by the server.
    visit = page.getByRole("form", { name: "Record a visit" });
    await visit.getByLabel("Visit date").fill(daysAgo(-3));
    await choose(visit, "Observed condition", "Healthy");
    await visit.getByLabel("What was observed").fill("Entered with the wrong year.");
    await visit.getByLabel("Recorded by").fill("Entoto Morning Planters");
    await visit.getByRole("button", { name: "Record visit" }).click();
    await expect(
      page
        .getByRole("form", { name: "Record a visit" })
        .getByText("A visit cannot be dated in the future"),
    ).toBeVisible();

    // A correction needs a reason.
    let correction = page.getByRole("form", { name: "Correct status" });
    await choose(correction, "Correct status", "Lost");
    await correction.getByRole("button", { name: "Save correction" }).click();
    await expect(
      page
        .getByRole("form", { name: "Correct status" })
        .getByText("Explain the correction", { exact: false }),
    ).toBeVisible();
    correction = page.getByRole("form", { name: "Correct status" });
    await choose(correction, "Correct status", "Lost");
    await correction.getByLabel("Reason").fill("Reported uprooted by the landowner after a storm.");
    await correction.getByRole("button", { name: "Save correction" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Status corrected" })).toBeVisible();
    await expect(statusSection).toContainText("Set by a status correction");

    // The tree's history keeps each kind of entry distinct.
    const history = page.getByRole("region", { name: "History", exact: true });
    for (const kind of ["Status correction", "Monitoring visit", "Registration"]) {
      await expect(history.getByText(kind, { exact: true }).first()).toBeVisible();
    }

    // The public profile shows the visits, the registration and the correction with its reason.
    await page.goto(`/trees/${publicId}`);
    await expect(page.getByText("Firm, new leaves at the crown.")).toBeVisible();
    await expect(page.getByText("Browsing damage on the lower leaves.")).toBeVisible();
    const changes = page.getByRole("region", { name: "Record changes" });
    await expect(changes).toContainText("Status corrected");
    await expect(changes).toContainText("Reported uprooted by the landowner after a storm.");
    await expect(changes).toContainText("Registered as planted.");
  });

  test("deletes visits, trees and projects, and removes a tree from its project", async ({
    page,
  }, testInfo) => {
    // One journey through every deletion: two trees, a visit and a project.
    test.setTimeout(90_000);
    const name = `Gurage Terrace Trial ${runLabel(testInfo.project.name)}`;
    await page.goto("/admin/projects/new");
    let form = page.getByRole("form", { name: "New project" });
    await form.getByLabel("Name").fill(name);
    await form
      .getByLabel("Summary")
      .fill("Terrace planting trial on farm boundaries near Butajira.");
    await form
      .getByLabel("Description")
      .fill("Farmers plant native shrubs along new soil terraces and track which ones establish.");
    await choose(form, "Category", "Agroforestry");
    await choose(form, "Region", "Central Ethiopia");
    await form.getByLabel("Locality").fill("Butajira");
    await form.getByLabel("Latitude").fill("8.12");
    await form.getByLabel("Longitude").fill("38.37");
    await form.getByRole("button", { name: "Create project" }).click();
    await expect(page).toHaveURL(/\/admin\/projects\/gurage-terrace-trial-[a-z0-9-]+\?created=1$/);
    const projectPath = new URL(page.url()).pathname;

    for (const species of ["Vernonia amygdalina", "Cordia africana"]) {
      await page.getByRole("link", { name: "Register a tree here" }).click();
      form = page.getByRole("form", { name: "Register a tree" });
      await form.getByLabel("Species").fill(species);
      await form.getByLabel("Planting date").fill(daysAgo(90));
      await form.getByLabel("Planted by").fill("Butajira terrace group");
      await choose(form, "Region", "Central Ethiopia");
      await form.getByLabel("Locality").fill("Butajira");
      await form.getByLabel("Latitude").fill("8.12");
      await form.getByLabel("Longitude").fill("38.37");
      await form.getByRole("button", { name: "Register tree" }).click();
      await expect(page).toHaveURL(/\/admin\/trees\/EGX-T-[0-9A-Z]{6}\?created=1$/);
      if (species === "Cordia africana") break;
      await page.goto(projectPath);
    }
    const treePath = new URL(page.url()).pathname;
    const publicId = treePath.split("/").pop()!;

    // A visit recorded in error is deleted and the status falls back.
    const visit = page.getByRole("form", { name: "Record a visit" });
    await choose(visit, "Observed condition", "Lost");
    await visit.getByLabel("What was observed").fill("Entered against the wrong tree.");
    await visit.getByLabel("Recorded by").fill("Butajira terrace group");
    await visit.getByRole("button", { name: "Record visit" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Visit recorded" })).toContainText(
      "to Lost",
    );
    await page.getByRole("link", { name: "Edit visit" }).first().click();
    await page.getByRole("button", { name: "Delete visit" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete visit" }).click();
    await expect(page).toHaveURL(new RegExp(`${treePath}\\?visit-deleted=1#history$`));
    await expect(page.getByRole("region", { name: "Status", exact: true })).toContainText(
      "Planted",
    );

    // Removing a tree from the project keeps the tree.
    await page.goto(projectPath);
    await page.getByRole("button", { name: `Remove ${publicId} from this project` }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("The tree, its visits and its QR code are kept.");
    await dialog.getByRole("button", { name: "Remove from project" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("link", { name: /Cordia africana/ })).toHaveCount(0);
    await page.goto(`/trees/${publicId}`);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Cordia africana");

    // Deleting the tree removes its profile; Cancel changes nothing.
    await page.goto(treePath);
    await page.getByRole("button", { name: "Delete tree" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Delete tree" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete tree" }).click();
    await expect(page).toHaveURL(/\/admin\/trees\?deleted=1$/);
    await expect(page.getByRole("status").filter({ hasText: "was deleted" })).toBeVisible();
    expect((await page.goto(`/trees/${publicId}`))?.status()).toBe(404);

    // Deleting the project keeps its remaining tree, now without a project.
    await page.goto(projectPath);
    await page.getByRole("button", { name: "Delete project" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("tree is kept");
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete project" }).click();
    await expect(page).toHaveURL(/\/admin\/projects\?deleted=1$/);
    expect((await page.goto(projectPath.replace("/admin", "")))?.status()).toBe(404);
    await page.goto(`/admin/trees?q=Vernonia`);
    await expect(page.getByRole("rowheader").filter({ hasText: "Vernonia" })).not.toHaveCount(0);
  });

  test("refuses to save over a change made after the form was opened", async ({
    page,
    context,
  }) => {
    const path = "/admin/projects/lake-tana-shoreline-buffer";
    await page.goto(path);
    const other = await context.newPage();
    await other.goto(path);

    const first = page.getByRole("form", { name: "Project details" });
    await first.getByLabel("Locality").fill(`Bahir Dar shoreline ${Date.now() % 1000}`);
    await first.getByRole("button", { name: "Save details" }).click();
    await expect(page.getByRole("status").filter({ hasText: "saved" })).toHaveText(
      "Project details saved.",
    );

    const second = other.getByRole("form", { name: "Project details" });
    await second
      .getByLabel("Summary")
      .fill("A shoreline buffer edited in a second window, too late.");
    await second.getByRole("button", { name: "Save details" }).click();
    await expect(
      other.getByRole("form", { name: "Project details" }).getByRole("alert"),
    ).toContainText("changed after you opened it");
    await expect(other.getByRole("link", { name: "Reload the latest version" })).toBeVisible();
    await other.close();
  });
});
