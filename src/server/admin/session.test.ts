import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/connection";
import { adminSessions } from "@/server/db/schema";
import { createSeededTestDatabase } from "../../../tests/setup/test-database";
import {
  createSession,
  findSession,
  hashSessionToken,
  passcodeMatches,
  SESSION_TTL_MS,
  sessionCookieName,
  sessionCookieOptions,
} from "./session";

const admin = {
  enabled: true as const,
  passcode: "correct-horse-battery",
  sessionSecret: "s".repeat(40),
};

let db: Database;
beforeAll(async () => {
  db = await createSeededTestDatabase();
});
afterAll(() => db.close());

describe("passcode check", () => {
  it("accepts only the exact passcode, whatever the length of the attempt", () => {
    expect(passcodeMatches("correct-horse-battery", admin)).toBe(true);
    expect(passcodeMatches("correct-horse-batter", admin)).toBe(false);
    expect(passcodeMatches("", admin)).toBe(false);
    expect(passcodeMatches("x".repeat(500), admin)).toBe(false);
  });
});

describe("sessions", () => {
  it("stores only a hash of the token, never the token itself", async () => {
    const { token } = await createSession(db, admin);
    const rows = await db.select().from(adminSessions);
    expect(rows.some((row) => row.tokenHash === token)).toBe(false);
    expect(rows.some((row) => row.tokenHash === hashSessionToken(token, admin))).toBe(true);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("expires eight hours after sign-in", async () => {
    const start = Date.UTC(2026, 11, 10, 8);
    const { token, expiresAt } = await createSession(db, admin, start);
    expect(expiresAt.getTime() - start).toBe(SESSION_TTL_MS);
    expect(await findSession(db, token, admin, start + SESSION_TTL_MS - 1000)).not.toBeNull();
    expect(await findSession(db, token, admin, start + SESSION_TTL_MS)).toBeNull();
  });

  it("ends every session when the secret or the passcode changes", async () => {
    const { token } = await createSession(db, admin);
    expect(await findSession(db, token, admin)).not.toBeNull();
    expect(await findSession(db, token, { ...admin, sessionSecret: "t".repeat(40) })).toBeNull();
    expect(await findSession(db, token, { ...admin, passcode: "another-passcode-123" })).toBeNull();
  });

  it("rejects unknown and oversized tokens", async () => {
    expect(await findSession(db, "not-a-session", admin)).toBeNull();
    expect(await findSession(db, "x".repeat(5000), admin)).toBeNull();
    expect(await findSession(db, "", admin)).toBeNull();
  });

  it("removes expired sessions when a new one starts", async () => {
    const old = Date.UTC(2020, 0, 1);
    await createSession(db, admin, old);
    await createSession(db, admin);
    const rows = await db.select().from(adminSessions);
    expect(rows.every((row) => row.expiresAt.getTime() > Date.UTC(2021, 0, 1))).toBe(true);
  });
});

describe("cookie", () => {
  it("is host-only, Secure and HttpOnly in production", () => {
    const expires = new Date();
    expect(sessionCookieName(true)).toBe("__Host-egox_admin");
    expect(sessionCookieOptions(true, expires)).toEqual({
      httpOnly: true,
      sameSite: "strict",
      secure: true,
      path: "/",
      expires,
    });
    expect(sessionCookieName(false)).toBe("egox_admin");
    expect(sessionCookieOptions(false, expires).secure).toBe(false);
  });
});
