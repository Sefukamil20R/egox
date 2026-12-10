import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSeededTestDatabase } from "../../tests/setup/test-database";
import type { Database } from "@/server/db/connection";
import { rateLimits } from "@/server/db/schema";
import { clientAddress, clientKey, consumeRateLimit } from "./rate-limit";

let db: Database;
beforeAll(async () => {
  db = await createSeededTestDatabase();
});
afterAll(() => db.close());

describe("rate limits", () => {
  it("count requests in fixed windows", async () => {
    const options = { key: "k1", bucket: "test", limit: 2, windowMs: 60_000 };
    const now = Date.parse("2026-12-10T10:00:10Z");
    const results = [];
    for (let i = 0; i < 3; i += 1) results.push(await consumeRateLimit(db, { ...options, now }));
    expect(results.map((r) => r.allowed)).toEqual([true, true, false]);
    expect(results[2]?.retryAfterSeconds).toBe(50);
    expect((await consumeRateLimit(db, { ...options, now: now + 60_000 })).allowed).toBe(true);
  });

  it("delete windows older than two days", async () => {
    const old = Date.parse("2026-12-01T00:00:00Z");
    await consumeRateLimit(db, {
      key: "old",
      bucket: "test",
      limit: 5,
      windowMs: 60_000,
      now: old,
    });
    await consumeRateLimit(db, {
      key: "new",
      bucket: "test",
      limit: 5,
      windowMs: 60_000,
      now: old + 3 * 86_400_000,
    });
    const keys = (await db.select().from(rateLimits)).map((r) => r.keyHash);
    expect(keys).not.toContain("old");
  });
});

describe("client keys", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 198.51.100.4" });

  it("ignore forwarding headers unless the proxy is trusted", () => {
    expect(clientAddress(headers, false)).toBeNull();
    // The right-most entry is the one the trusted proxy appended.
    expect(clientAddress(headers, true)).toBe("198.51.100.4");
    expect(clientAddress(new Headers(), true)).toBeNull();
  });

  it("are keyed hashes that never contain the address", async () => {
    const key = clientKey("198.51.100.4", "a".repeat(32));
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain("198.51.100.4");
    expect(key).not.toBe(clientKey("198.51.100.4", "b".repeat(32)));
    await consumeRateLimit(db, { key, bucket: "assistant-visitor", limit: 5, windowMs: 60_000 });
    const stored = JSON.stringify(await db.select().from(rateLimits));
    expect(stored).not.toContain("198.51.100");
  });
});
