import "server-only";
/**
 * Admin access: one shared passcode, server-side sessions.
 *
 * - Sign-in compares HMACs of the passcodes in constant time, after a rate
 *   limit (per client and site-wide), and starts a fresh session every time.
 * - The browser holds a random 256-bit token in an HttpOnly, SameSite=Strict
 *   cookie (`__Host-` prefixed and Secure in production). The database holds
 *   only an HMAC of it, keyed by a value derived from SESSION_SECRET and
 *   ADMIN_PASSCODE: a copied database cannot be used to sign in, and changing
 *   either setting ends every session at once.
 * - Sessions end 30 days after sign-in (not extended by activity), on
 *   sign-out, or with "sign out of all devices".
 * - `requireAdmin()` is the authorization check. Every admin page, layout and
 *   server action calls it; proxy middleware is never relied on.
 */
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq, gt, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Database } from "@/server/db/connection";
import { getDb } from "@/server/db";
import { adminSessions } from "@/server/db/schema";
import { getServerEnv } from "@/server/env";
import type { AdminConfig } from "@/server/env.schema";
import { clientAddress, clientKey, consumeRateLimit } from "@/server/rate-limit";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_LIMIT_PER_CLIENT = 5;
export const LOGIN_LIMIT_SITE = 50;
export const LOGIN_PATH = "/admin/login";

type EnabledAdmin = Extract<AdminConfig, { enabled: true }>;

/** Cookie name: `__Host-` makes the browser require Secure, path=/ and no Domain. */
export function sessionCookieName(isProduction: boolean): string {
  return isProduction ? "__Host-egox_admin" : "egox_admin";
}

export function sessionCookieOptions(isProduction: boolean, expires: Date) {
  return {
    httpOnly: true,
    sameSite: "strict" as const,
    secure: isProduction,
    path: "/",
    expires,
  };
}

/** Key for session hashes, derived from both settings so rotating either ends all sessions. */
function sessionKey(admin: EnabledAdmin): Buffer {
  return createHmac("sha256", admin.sessionSecret).update(`session:${admin.passcode}`).digest();
}

export function hashSessionToken(token: string, admin: EnabledAdmin): string {
  return createHmac("sha256", sessionKey(admin)).update(token).digest("hex");
}

/** Constant-time comparison: both sides are hashed to the same length first. */
export function passcodeMatches(candidate: string, admin: EnabledAdmin): boolean {
  const digest = (value: string) =>
    createHmac("sha256", admin.sessionSecret).update(`passcode:${value}`).digest();
  return timingSafeEqual(digest(candidate), digest(admin.passcode));
}

export async function createSession(db: Database, admin: EnabledAdmin, now = Date.now()) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(now + SESSION_TTL_MS);
  await db.delete(adminSessions).where(lt(adminSessions.expiresAt, new Date(now)));
  await db.insert(adminSessions).values({
    tokenHash: hashSessionToken(token, admin),
    createdAt: new Date(now),
    expiresAt,
  });
  return { token, expiresAt };
}

export async function findSession(
  db: Database,
  token: string,
  admin: EnabledAdmin,
  now = Date.now(),
) {
  if (!token || token.length > 100) return null;
  const row = await db.query.adminSessions.findFirst({
    where: (s, { and }) =>
      and(eq(s.tokenHash, hashSessionToken(token, admin)), gt(s.expiresAt, new Date(now))),
  });
  return row ? { createdAt: row.createdAt, expiresAt: row.expiresAt } : null;
}

export type AdminSession = { createdAt: Date; expiresAt: Date };

/** The current admin session, or null. Memoised for one request. */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  // Read the request's cookies first, whatever the configuration: this makes
  // every page that checks the session render per request, never at build time.
  const store = await cookies();
  const env = getServerEnv();
  if (!env.admin.enabled) return null;
  const token = store.get(sessionCookieName(env.isProduction))?.value;
  if (!token) return null;
  return findSession(await getDb(), token, env.admin);
});

/**
 * The authorization check. Call it first in every admin page, layout and
 * server action. Without a valid session it redirects to sign-in, so nothing
 * after it runs.
 */
export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect(LOGIN_PATH);
  return session;
}

export type LoginResult =
  | { ok: true }
  | { ok: false; reason: "disabled" | "invalid" | "limited"; retryAfterSeconds?: number };

/** Checks the rate limits and the passcode, and on success starts a session and sets the cookie. */
export async function signIn(passcode: string): Promise<LoginResult> {
  const env = getServerEnv();
  if (!env.admin.enabled) return { ok: false, reason: "disabled" };
  const db = await getDb();
  const address = clientAddress(await headers(), env.trustProxy);
  const window = { bucket: "admin-login", windowMs: LOGIN_WINDOW_MS };
  const [client, site] = await Promise.all([
    consumeRateLimit(db, {
      ...window,
      key: clientKey(address, env.rateLimitSecret),
      limit: LOGIN_LIMIT_PER_CLIENT,
    }),
    consumeRateLimit(db, { ...window, key: "site", limit: LOGIN_LIMIT_SITE }),
  ]);
  if (!client.allowed || !site.allowed) {
    return {
      ok: false,
      reason: "limited",
      retryAfterSeconds: Math.max(client.retryAfterSeconds, site.retryAfterSeconds),
    };
  }
  if (!passcodeMatches(passcode, env.admin)) return { ok: false, reason: "invalid" };

  const { token, expiresAt } = await createSession(db, env.admin);
  (await cookies()).set(
    sessionCookieName(env.isProduction),
    token,
    sessionCookieOptions(env.isProduction, expiresAt),
  );
  return { ok: true };
}

/** Ends this browser's session (or every session) and clears the cookie. */
export async function signOut({ everywhere = false } = {}) {
  const env = getServerEnv();
  const store = await cookies();
  const name = sessionCookieName(env.isProduction);
  const token = store.get(name)?.value;
  if (env.admin.enabled) {
    const db = await getDb();
    if (everywhere) await db.delete(adminSessions);
    else if (token) {
      await db
        .delete(adminSessions)
        .where(eq(adminSessions.tokenHash, hashSessionToken(token, env.admin)));
    }
  }
  store.delete({ name, path: "/", secure: env.isProduction, httpOnly: true, sameSite: "strict" });
}
