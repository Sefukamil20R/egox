import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createSeededTestDatabase } from "../../../../tests/setup/test-database";
import type { Database } from "@/server/db/connection";
import { parseEnv } from "@/server/env.schema";

let db: Database;
const env = parseEnv({
  NODE_ENV: "test",
  APP_BASE_URL: "http://localhost:3100",
  ASSISTANT_VISITOR_RPM: "3",
  TRUST_PROXY: "true",
  RATE_LIMIT_SECRET: "s".repeat(32),
});

vi.mock("@/server/env", () => ({ getServerEnv: () => env }));
vi.mock("@/server/db", () => ({ getDb: async () => db }));

const { POST } = await import("./route");

beforeAll(async () => {
  db = await createSeededTestDatabase();
});
afterAll(() => db.close());

let ip = 0;
function post(body: unknown, headers: Record<string, string> = {}) {
  ip += 1;
  return POST(
    new Request("http://localhost:3100/api/assistant", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3100",
        "x-forwarded-for": `192.0.2.${ip}`,
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/assistant", () => {
  it("answers with one of the three states and is never cached", async () => {
    const response = await post({ question: "What does a paused project mean?" });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const answer = await response.json();
    expect(answer).toMatchObject({ state: "passages", reason: "not_configured" });
    expect(answer.passages[0].source).toMatchObject({
      id: "guide:vocabulary",
      href: "/about#project-status",
    });

    expect(await (await post({ question: "How do I bake bread?" })).json()).toMatchObject({
      state: "no_answer",
      reason: "not_found",
    });
  });

  it("links record sources to their public pages", async () => {
    const answer = await (await post({ question: "Who planted the Faidherbia albida?" })).json();
    expect(answer.passages[0].source).toMatchObject({
      kind: "tree",
      href: "/trees/EGX-T-F8DH4P",
      url: null,
    });
  });

  it("refuses other sites, other content types and bad input", async () => {
    expect((await post({ question: "x" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post({ question: "x" }, { "content-type": "text/plain" })).status).toBe(415);
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ question: "   " })).status).toBe(400);
    expect((await post({ question: "x".repeat(501) })).status).toBe(400);
    expect((await post({ question: "x".repeat(5000) })).status).toBe(413);
  });

  it("rate-limits each visitor by a hash of the proxied address", async () => {
    const headers = { "x-forwarded-for": "203.0.113.50" };
    const statuses = [];
    for (let i = 0; i < 4; i += 1) {
      statuses.push((await post({ question: "What is agroforestry?" }, headers)).status);
    }
    expect(statuses).toEqual([200, 200, 200, 429]);
    const limited = await post({ question: "What is agroforestry?" }, headers);
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await limited.json()).retryAfter).toBeGreaterThan(0);
    // Another visitor is unaffected.
    expect((await post({ question: "What is agroforestry?" })).status).toBe(200);
  });

  it("logs nothing about the question", async () => {
    const spies = (["log", "info", "warn", "error"] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    );
    await post({ question: "What is agroforestry? secret-marker" });
    for (const spy of spies) {
      expect(JSON.stringify(spy.mock.calls)).not.toContain("secret-marker");
      spy.mockRestore();
    }
  });
});
