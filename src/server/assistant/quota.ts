import type { AssistantLimits } from "@/server/env.schema";
import type { Database } from "@/server/db/connection";
import { and, eq } from "drizzle-orm";
import { rateLimits } from "@/server/db/schema";
import { consumeRateLimit } from "@/server/rate-limit";

/**
 * Site-wide guard for Gemini calls on the free tier.
 *
 * - Application caps per minute and per Pacific-time day (Google's daily quota
 *   resets at midnight Pacific). They are configurable and must stay below the
 *   limits shown in Google AI Studio; they protect the free quota, they are not
 *   a billing control.
 * - After a 429, calls pause for the delay Google gives (or 60 s), or until the
 *   next Pacific midnight when the daily quota is used up. The pause is kept in
 *   memory, which is enough for a single server process.
 */

const GEMINI_KEY = "site:gemini";
const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
export const DEFAULT_PAUSE_SECONDS = 60;

const pacificParts = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function pacific(now: number) {
  const parts = Object.fromEntries(
    pacificParts.formatToParts(now).map((part) => [part.type, Number(part.value)]),
  ) as Record<string, number>;
  return parts;
}

/** A stable number for the current Pacific calendar day (UTC midnight of that date). */
export function pacificDayStart(now: number): number {
  const p = pacific(now);
  return Date.UTC(p.year ?? 1970, (p.month ?? 1) - 1, p.day ?? 1);
}

/** Milliseconds until the next midnight in Pacific time. */
export function msUntilPacificMidnight(now: number): number {
  const p = pacific(now);
  const elapsed = ((p.hour ?? 0) * 3600 + (p.minute ?? 0) * 60 + (p.second ?? 0)) * 1000;
  return Math.max(MINUTE_MS, DAY_MS - elapsed);
}

const state = globalThis as unknown as { egoxGeminiPausedUntil?: number };

export function geminiPausedUntil(now = Date.now()): number | null {
  const until = state.egoxGeminiPausedUntil;
  return until && until > now ? until : null;
}

export function pauseGemini(
  failure: "rate_limited" | "quota_exhausted",
  retryAfterSeconds: number | null,
  now = Date.now(),
): void {
  const ms =
    failure === "quota_exhausted"
      ? msUntilPacificMidnight(now)
      : (retryAfterSeconds ?? DEFAULT_PAUSE_SECONDS) * 1000;
  state.egoxGeminiPausedUntil = Math.max(state.egoxGeminiPausedUntil ?? 0, now + ms);
}

export function resetGeminiPause(): void {
  delete state.egoxGeminiPausedUntil;
}

/** Counts one Gemini call against the site caps; false means do not call. */
export async function takeGeminiAllowance(
  db: Database,
  limits: AssistantLimits,
  now = Date.now(),
): Promise<boolean> {
  const day = await consumeRateLimit(db, {
    key: GEMINI_KEY,
    bucket: "gemini-day",
    limit: limits.maxPerDay,
    windowMs: DAY_MS,
    windowStart: pacificDayStart(now),
    now,
  });
  if (!day.allowed) return false;
  const minute = await consumeRateLimit(db, {
    key: GEMINI_KEY,
    bucket: "gemini-minute",
    limit: limits.maxPerMinute,
    windowMs: MINUTE_MS,
    now,
  });
  return minute.allowed;
}

/**
 * Gemini calls counted against today's cap (the current Pacific day), read
 * without counting a request. For the management dashboard.
 */
export async function geminiCallsToday(db: Database, now = Date.now()): Promise<number> {
  const [row] = await db
    .select({ count: rateLimits.count })
    .from(rateLimits)
    .where(
      and(
        eq(rateLimits.keyHash, GEMINI_KEY),
        eq(rateLimits.bucket, "gemini-day"),
        eq(rateLimits.windowStart, pacificDayStart(now)),
      ),
    );
  return row?.count ?? 0;
}
