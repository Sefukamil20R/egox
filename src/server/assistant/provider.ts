/**
 * What the assistant needs from an AI provider. Gemini is the only
 * implementation; another provider can be substituted behind this interface.
 */

/** A retrieved passage as given to the provider. */
export type ProviderPassage = { n: number; title: string; section: string | null; text: string };

/** The provider's structured reply, before the server checks it. */
export type ProviderReply = {
  sufficient: boolean;
  claims: { text: string; sources: number[] }[];
  uncertainty: string | null;
};

export type ProviderFailure =
  /** Per-minute rate limit: try again after `retryAfterSeconds`. */
  | "rate_limited"
  /** Daily quota used up. */
  | "quota_exhausted"
  | "timeout"
  /** Network failure or a server error at the provider. */
  | "unavailable"
  /** The provider refused the request: bad key, model not available, blocked content. */
  | "rejected"
  /** The reply did not match the required structure. */
  | "invalid_response";

export class ProviderError extends Error {
  constructor(
    readonly failure: ProviderFailure,
    readonly status: number | null = null,
    readonly retryAfterSeconds: number | null = null,
  ) {
    super(`AI provider failure: ${failure}${status ? ` (HTTP ${status})` : ""}`);
    this.name = "ProviderError";
  }
}

export interface AnswerProvider {
  readonly name: "Gemini";
  readonly model: string;
  answer(question: string, passages: ProviderPassage[]): Promise<ProviderReply>;
}
