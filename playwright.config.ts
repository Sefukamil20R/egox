import { defineConfig, devices } from "@playwright/test";
import { E2E_ADMIN_PASSCODE, E2E_SESSION_SECRET } from "./tests/support/admin";

const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

/**
 * Management dashboard tests run against a second server with its own
 * database, so the records they create never change what the public-site tests
 * count. The passcode and secret below exist only for that throwaway test
 * server; real values come from the deployment environment.
 */
const ADMIN_PORT = 3101;
const ADMIN_BASE_URL = `http://localhost:${ADMIN_PORT}`;
const ADMIN_SPECS = /admin(-[a-z-]+)?\.spec\.ts$/;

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
    // Tests start as a returning visitor, so the homepage entrance (once per
    // session) does not sit in front of every test; intro.spec.ts covers it.
    storageState: {
      cookies: [
        {
          name: "egox_intro",
          value: "1",
          domain: "localhost",
          path: "/",
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    },
  },
  projects: [
    { name: "desktop", testIgnore: ADMIN_SPECS, use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testIgnore: ADMIN_SPECS, use: { ...devices["Pixel 7"] } },
    {
      // After the public-site projects, so the two suites never compete for the machine.
      name: "admin-desktop",
      testMatch: /admin\.spec\.ts$/,
      dependencies: ["desktop", "mobile"],
      use: { ...devices["Desktop Chrome"], baseURL: ADMIN_BASE_URL },
    },
    {
      // After desktop, so the two never compete for the site-wide sign-in limit.
      name: "admin-mobile",
      testMatch: /admin\.spec\.ts$/,
      dependencies: ["admin-desktop"],
      use: { ...devices["Pixel 7"], baseURL: ADMIN_BASE_URL },
    },
    {
      // Last: ends every session on the admin test server.
      name: "admin-sign-out-everywhere",
      testMatch: /admin-sign-out\.spec\.ts$/,
      dependencies: ["admin-mobile"],
      use: { ...devices["Desktop Chrome"], baseURL: ADMIN_BASE_URL },
    },
  ],
  webServer: [
    {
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
        ADMIN_PASSCODE: "",
      },
    },
    {
      command: `npm run db:reset && npm run start -- --port ${ADMIN_PORT}`,
      url: ADMIN_BASE_URL,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        APP_BASE_URL: ADMIN_BASE_URL,
        DATABASE_URL: "file:./data/e2e-admin.db",
        GEMINI_API_KEY: "",
        ADMIN_PASSCODE: E2E_ADMIN_PASSCODE,
        SESSION_SECRET: E2E_SESSION_SECRET,
        // Each test signs in from its own X-Forwarded-For address, so the
        // per-client sign-in limit can be tested without blocking other tests.
        TRUST_PROXY: "true",
      },
    },
  ],
});
