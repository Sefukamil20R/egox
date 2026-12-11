import { ThinkingLevel } from "@google/genai";

/*
 * Request settings shared by the Gemini provider and `npm run assistant:check`.
 * No secrets here, so the check script can import it outside the server bundle.
 */

/**
 * Keeps thinking to the minimum, which keeps answers fast and within the free
 * tier. Gemini 2.x turns it off with a zero budget; Gemini 3 and later reject
 * a zero budget (HTTP 400) and take a thinking level instead.
 */
export function thinkingConfigFor(model: string) {
  return /^(models\/)?gemini-[12]\./.test(model)
    ? { thinkingBudget: 0 }
    : { thinkingLevel: ThinkingLevel.MINIMAL };
}
