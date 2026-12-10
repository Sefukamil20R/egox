import { NextResponse } from "next/server";
import { type AssistantError, assistantRequestSchema } from "@/domain/assistant";
import { askAssistant, getAnswerProvider } from "@/server/assistant";
import { getDb } from "@/server/db";
import { getServerEnv } from "@/server/env";
import { clientAddress, clientKey, consumeRateLimit } from "@/server/rate-limit";

/**
 * POST /api/assistant  { question }  →  AssistantAnswer
 *
 * Nothing here is logged or stored except a per-visitor request count keyed by
 * an HMAC of the client address. Provider failures are not HTTP errors: they
 * come back as the `passages` state with a reason.
 */

const MAX_BODY_BYTES = 4_096;
const NO_STORE = { "Cache-Control": "no-store" };

function fail(status: number, body: AssistantError, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

/** Browsers send Origin on POST; anything from another site is refused. */
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  const allowed = new Set([new URL(request.url).origin]);
  const base = getServerEnv().appBaseUrl;
  if (base) allowed.add(base.origin);
  return allowed.has(origin);
}

/** GET /api/assistant → whether questions are sent to an AI provider (for the privacy note). */
export function GET() {
  const provider = getAnswerProvider();
  return NextResponse.json(
    { provider: provider ? { name: provider.name, model: provider.model } : null },
    { headers: NO_STORE },
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, { error: "Requests must come from this site." });
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return fail(415, { error: "Send the question as JSON." });
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    return fail(413, { error: "That question is too long." });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, { error: "Send the question as JSON." });
  }
  const parsed = assistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, { error: parsed.error.issues[0]?.message ?? "Check the question." });
  }

  const env = getServerEnv();
  let db;
  try {
    db = await getDb();
    const limit = await consumeRateLimit(db, {
      key: clientKey(clientAddress(request.headers, env.trustProxy), env.rateLimitSecret),
      bucket: "assistant-visitor",
      limit: env.assistantLimits.visitorPerMinute,
      windowMs: 60_000,
    });
    if (!limit.allowed) {
      return fail(
        429,
        { error: "That's a lot of questions at once.", retryAfter: limit.retryAfterSeconds },
        { "Retry-After": String(limit.retryAfterSeconds) },
      );
    }
    const answer = await askAssistant(db, parsed.data.question);
    return NextResponse.json(answer, { headers: NO_STORE });
  } catch (error) {
    console.error(
      `[assistant] request failed: ${error instanceof Error ? error.name : "unknown error"}`,
    );
    return fail(503, { error: "The assistant can't reach its records right now." });
  }
}
