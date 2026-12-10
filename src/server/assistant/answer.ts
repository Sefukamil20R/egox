import type { AssistantAnswer, CitedPassage, Claim, PassagesReason } from "@/domain/assistant";
import type { Database } from "@/server/db/connection";
import type { AssistantLimits } from "@/server/env.schema";
import type { Passage } from "./passages";
import { type AnswerProvider, ProviderError, type ProviderReply } from "./provider";
import { geminiPausedUntil, pauseGemini, takeGeminiAllowance } from "./quota";
import { retrieve } from "./retrieve";

export const MAX_CLAIMS = 6;

/**
 * Checks the model's reply against what it was given: a citation counts only if
 * it names a passage supplied in this request, a claim with no valid citation
 * is dropped, and an empty or self-declared insufficient reply is not shown as
 * an answer. Returns null when nothing usable is left.
 */
export function verifyReply(
  reply: ProviderReply,
  supplied: number,
): { claims: Claim[]; uncertainty: string | null } | "insufficient" | null {
  const claims = reply.claims
    .map((claim) => ({
      text: claim.text.replace(/\s+/g, " ").trim(),
      cites: [...new Set(claim.sources)]
        .filter((n) => Number.isInteger(n) && n >= 1 && n <= supplied)
        .sort((a, b) => a - b),
    }))
    .filter((claim) => claim.text.length > 0 && claim.cites.length > 0)
    .slice(0, MAX_CLAIMS);
  if (claims.length === 0) return reply.sufficient ? null : "insufficient";
  return {
    claims,
    uncertainty:
      reply.uncertainty ??
      (reply.sufficient ? null : "The sources only partly answer this question."),
  };
}

const REASON_FOR_FAILURE: Record<ProviderError["failure"], PassagesReason> = {
  rate_limited: "quota_paused",
  quota_exhausted: "quota_paused",
  timeout: "timeout",
  unavailable: "provider_error",
  rejected: "provider_error",
  invalid_response: "invalid_response",
};

export type AnswerDeps = {
  db: Database;
  provider: AnswerProvider | null;
  limits: AssistantLimits;
  /** Curated passages plus live record passages, built by the caller. */
  passages: Passage[];
  now?: number;
};

export async function answerQuestion(question: string, deps: AnswerDeps): Promise<AssistantAnswer> {
  const now = deps.now ?? Date.now();
  const retrieved = retrieve(deps.passages, question);
  if (retrieved.length === 0) return { state: "no_answer", question, reason: "not_found" };

  const passages: CitedPassage[] = retrieved.map(({ passage }, i) => ({
    n: i + 1,
    text: passage.text,
    source: passage.source,
  }));
  const fallback = (reason: PassagesReason): AssistantAnswer => ({
    state: "passages",
    question,
    reason,
    passages,
  });

  const { provider } = deps;
  if (!provider) return fallback("not_configured");
  if (geminiPausedUntil(now)) return fallback("quota_paused");
  if (!(await takeGeminiAllowance(deps.db, deps.limits, now))) return fallback("site_limit");

  let reply: ProviderReply;
  try {
    reply = await provider.answer(
      question,
      passages.map((p) => ({
        n: p.n,
        title: p.source.title,
        section: p.source.section,
        text: p.text,
      })),
    );
  } catch (error) {
    const failure = error instanceof ProviderError ? error : new ProviderError("unavailable");
    if (failure.failure === "rate_limited" || failure.failure === "quota_exhausted") {
      pauseGemini(failure.failure, failure.retryAfterSeconds, now);
    }
    // Status and failure class only: never the question, the passages or the key.
    console.warn(
      `[assistant] ${provider.name} call failed: ${failure.failure}${failure.status ? ` (HTTP ${failure.status})` : ""}`,
    );
    return fallback(REASON_FOR_FAILURE[failure.failure]);
  }

  const verified = verifyReply(reply, passages.length);
  if (verified === "insufficient") return { state: "no_answer", question, reason: "insufficient" };
  if (!verified) return fallback("invalid_response");

  const cited = new Set(verified.claims.flatMap((c) => c.cites));
  return {
    state: "generated",
    question,
    claims: verified.claims,
    uncertainty: verified.uncertainty,
    passages: passages.filter((p) => cited.has(p.n)),
    provider: { name: provider.name, model: provider.model },
  };
}
