import "server-only";
import { ApiError, GoogleGenAI, Type } from "@google/genai";
import { thinkingConfigFor } from "./gemini-config";
import { buildPrompt, SYSTEM_INSTRUCTION } from "./prompt";
import {
  type AnswerProvider,
  ProviderError,
  type ProviderPassage,
  type ProviderReply,
} from "./provider";

/**
 * Gemini through the official SDK, on the free tier. One `generateContent` call
 * per question: no retries (the SDK only retries when `retryOptions` is set,
 * and attempts is pinned to 1 here), no Search grounding, no caching, no
 * fallback to another model.
 */

export const GEMINI_TIMEOUT_MS = 15_000;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    sufficient: { type: Type.BOOLEAN },
    claims: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          text: { type: Type.STRING },
          sources: { type: Type.ARRAY, items: { type: Type.INTEGER } },
        },
        required: ["text", "sources"],
      },
    },
    uncertainty: { type: Type.STRING, nullable: true },
  },
  required: ["sufficient", "claims", "uncertainty"],
};

/** Seconds Google asks us to wait, from a 429 body (`"retryDelay": "23s"`). */
export function parseRetryDelay(message: string): number | null {
  const match = /"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/.exec(message);
  return match?.[1] ? Math.ceil(Number(match[1])) : null;
}

/**
 * True for the SDK's ApiError. Checked by shape as well as by class: in the
 * Next.js server bundle the SDK can load twice (ESM and CommonJS), and then
 * `instanceof` fails and an HTTP error would be misreported as "unavailable".
 */
function isApiError(error: unknown): error is { status: number; message: string } {
  if (error instanceof ApiError) return true;
  return (
    error instanceof Error &&
    error.name === "ApiError" &&
    typeof (error as { status?: unknown }).status === "number"
  );
}

export function classifyError(error: unknown): ProviderError {
  if (error instanceof ProviderError) return error;
  if (isApiError(error)) {
    const { status, message } = error;
    if (status === 429) {
      const daily = /PerDay/i.test(message);
      return new ProviderError(
        daily ? "quota_exhausted" : "rate_limited",
        429,
        daily ? null : parseRetryDelay(message),
      );
    }
    if (status === 408 || status === 504) return new ProviderError("timeout", status);
    if (status >= 500) return new ProviderError("unavailable", status);
    return new ProviderError("rejected", status);
  }
  if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
    return new ProviderError("timeout");
  }
  return new ProviderError("unavailable");
}

/** Checks the shape of the model's JSON; anything else is an invalid response. */
export function parseReply(text: string | undefined): ProviderReply {
  let data: unknown;
  try {
    data = JSON.parse(text ?? "");
  } catch {
    throw new ProviderError("invalid_response");
  }
  if (typeof data !== "object" || data === null) throw new ProviderError("invalid_response");
  const { sufficient, claims, uncertainty } = data as Record<string, unknown>;
  if (typeof sufficient !== "boolean" || !Array.isArray(claims)) {
    throw new ProviderError("invalid_response");
  }
  return {
    sufficient,
    claims: claims.flatMap((claim: unknown) => {
      if (typeof claim !== "object" || claim === null) return [];
      const { text: claimText, sources } = claim as Record<string, unknown>;
      if (typeof claimText !== "string" || !Array.isArray(sources)) return [];
      return [{ text: claimText, sources: sources.filter((n) => Number.isInteger(n)) as number[] }];
    }),
    uncertainty: typeof uncertainty === "string" && uncertainty.trim() ? uncertainty.trim() : null,
  };
}

export function createGeminiProvider(apiKey: string, model: string): AnswerProvider {
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: GEMINI_TIMEOUT_MS, retryOptions: { attempts: 1 } },
  });
  return {
    name: "Gemini",
    model,
    async answer(question: string, passages: ProviderPassage[]) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: buildPrompt(question, passages),
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
            temperature: 0.2,
            maxOutputTokens: 800,
            thinkingConfig: thinkingConfigFor(model),
            abortSignal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
          },
        });
        return parseReply(response.text);
      } catch (error) {
        throw classifyError(error);
      }
    },
  };
}
