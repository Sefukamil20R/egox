/**
 * Every dashboard action must check the session before it reads input or
 * touches the database. This calls each exported action with no session and
 * asserts that it stops at `requireAdmin()`. New actions are covered
 * automatically, because the test iterates the module's exports.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const redirectedToSignIn = new Error("NEXT_REDIRECT:/admin/login");

const requireAdmin = vi.fn(async () => {
  throw redirectedToSignIn;
});
const getDb = vi.fn(async () => {
  throw new Error("The database was reached without a session");
});

vi.mock("@/server/admin/session", () => ({ requireAdmin }));
vi.mock("@/server/db", () => ({ getDb }));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(() => {
    throw new Error("Revalidated without a session");
  }),
}));

const actions = await import("./actions");
const { IDLE_FORM } = await import("./form-state");

function sampleForm() {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    name: "Bale Highlands Seed Network",
    status: "lost",
    note: "Attempted without a session.",
    revision: "2026-12-10T08:00:00.000Z",
    observedOn: "2026-12-01",
    condition: "healthy",
  })) {
    data.set(key, value);
  }
  return data;
}

describe("dashboard actions without a session", () => {
  beforeEach(() => {
    requireAdmin.mockClear();
    getDb.mockClear();
  });

  const exported = Object.entries(actions);

  it("exports only server actions", () => {
    expect(exported.length).toBeGreaterThanOrEqual(8);
    for (const [, value] of exported) expect(typeof value).toBe("function");
  });

  it.each(exported)("%s redirects to sign-in and changes nothing", async (_name, action) => {
    // Identifiers first (as `.bind` supplies them), then the form state and data.
    const args = [
      ...Array.from({ length: Math.max(0, action.length - 2) }, () => "EGX-T-W4NZ2A"),
      IDLE_FORM,
      sampleForm(),
    ];
    await expect((action as (...a: unknown[]) => Promise<unknown>)(...args)).rejects.toBe(
      redirectedToSignIn,
    );
    expect(requireAdmin).toHaveBeenCalledTimes(1);
    expect(getDb).not.toHaveBeenCalled();
  });
});

describe("dashboard pages", () => {
  it("check the session in every page and layout, not only the shared layout", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const root = join(process.cwd(), "src/app/admin/(console)");
    const files = (readdirSync(root, { recursive: true }) as string[])
      .filter((file) => /(^|[\\/])(page|layout)\.tsx$/.test(file))
      .map((file) => join(root, file));
    expect(files.length).toBeGreaterThanOrEqual(8);
    for (const file of files) {
      expect(readFileSync(file, "utf8"), file).toMatch(/await requireAdmin\(\)/);
    }
  });
});
