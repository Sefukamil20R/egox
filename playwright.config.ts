import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

/**
 * End-to-end tests run against the production build (`npm run test:e2e` builds
 * first), on a desktop and a mobile viewport. They use their own database file,
 * reset to the sample data before the server starts, so tests never touch the
 * development database and always see the same records.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // One production server serves every worker; more workers than this only
  // measure how fast a laptop can render pages in parallel, not app behaviour.
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? "github" : "list",
  // Pages with a WebGL map render more slowly while four workers share one server.
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run db:reset && npm run start -- --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      APP_BASE_URL: BASE_URL,
      DATABASE_URL: "file:./data/e2e.db",
      // Never call Gemini from tests, even if a developer's .env.local has a key.
      // The AI-written state is exercised with a mocked response in the browser.
      GEMINI_API_KEY: "",
      // All test requests share one client key (no trusted proxy), so the
      // per-visitor limit is raised here; its 429 path is tested separately.
      ASSISTANT_VISITOR_RPM: "1000",
    },
  },
});
