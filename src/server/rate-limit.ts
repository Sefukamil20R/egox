import { createHmac, randomBytes } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import type { Database } from "@/server/db/connection";
import { rateLimits } from "@/server/db/schema";

/**
 * Fixed-window rate limiting stored in the database, so limits survive restarts
 * and hold across server instances. Callers pass an already hashed key: raw
 * client addresses never reach the database.
 */

const RETENTION_MS = 2 * 24 * 60 * 60 * 1000;

export type RateLimitResult = { allowed: boolean; count: number; retryAfterSeconds: number };

/** Counts one request in the current window and says whether it is within `limit`. */
export async function consumeRateLimit(
  db: Database,
  {
    key,
    bucket,
    limit,
    windowMs,
    windowStart,
    now = Date.now(),
  }: {
    key: string;
    bucket: string;
    limit: number;
    windowMs: number;
    /** Overrides the aligned window start, e.g. for calendar days in another time zone. */
    windowStart?: number;
    now?: number;
  },
): Promise<RateLimitResult> {
  const start = windowStart ?? Math.floor(now / windowMs) * windowMs;
  const [row] = await db
    .insert(rateLimits)
    .values({ keyHash: key, bucket, windowStart: start, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.keyHash, rateLimits.bucket, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  await db.delete(rateLimits).where(lt(rateLimits.windowStart, now - RETENTION_MS));
  const count = row?.count ?? 1;
  return {
    allowed: count <= limit,
    count,
    retryAfterSeconds: Math.max(1, Math.ceil((start + windowMs - now) / 1000)),
  };
}

const processSecret = randomBytes(32).toString("hex");

/**
 * The client's address, as far as it can be known. Next.js gives route handlers
 * no socket address, so without a trusted proxy every visitor shares one key.
 * With `TRUST_PROXY=true`, the right-most `X-Forwarded-For` entry is used: it is
 * the one appended by the proxy itself, so a client cannot forge it.
 */
export function clientAddress(headers: Headers, trustProxy: boolean): string | null {
  if (!trustProxy) return null;
  const forwarded = headers.get("x-forwarded-for");
  const last = forwarded
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .at(-1);
  return last ?? null;
}

/** HMAC-SHA256 of the client address (or a shared label), so the raw IP is never stored. */
export function clientKey(address: string | null, secret: string | null): string {
  return createHmac("sha256", secret ?? processSecret)
    .update(address ?? "unidentified-client")
    .digest("hex");
}
