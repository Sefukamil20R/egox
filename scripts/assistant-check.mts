/**
 * npm run assistant:check
 *
 * Makes ONE small Gemini request with the configured key and model, to confirm
 * the model is available to this key in this region. It uses one request of the
 * free quota and never retries. The key is never printed.
 */
import { existsSync } from "node:fs";
import { ApiError, GoogleGenAI } from "@google/genai";
import { thinkingConfigFor } from "../src/server/assistant/gemini-config";
import { parseEnv, RECOMMENDED_GEMINI_MODEL } from "../src/server/env.schema";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const env = parseEnv(process.env);

if (!env.gemini.configured) {
  console.info(`Gemini is not configured: ${env.gemini.reason}.`);
  console.info(
    `Set GEMINI_API_KEY and GEMINI_MODEL (recommended: ${RECOMMENDED_GEMINI_MODEL}) in .env.local.`,
  );
  process.exit(1);
}

const { apiKey, model } = env.gemini;
const client = new GoogleGenAI({
  apiKey,
  httpOptions: { timeout: 15_000, retryOptions: { attempts: 1 } },
});

try {
  const response = await client.models.generateContent({
    model,
    contents: "Reply with the single word: ok",
    config: { maxOutputTokens: 5, temperature: 0, thinkingConfig: thinkingConfigFor(model) },
  });
  console.info(`OK: ${model} answered (${JSON.stringify(response.text?.trim() ?? "")}).`);
  console.info(
    `App caps: ${env.assistantLimits.maxPerMinute}/min, ${env.assistantLimits.maxPerDay}/day. ` +
      "Check they are below the limits Google AI Studio shows for this project and model.",
  );
} catch (error) {
  if (error instanceof ApiError) {
    const hint =
      error.status === 429
        ? "free-tier rate limit or daily quota reached; try later"
        : error.status === 404
          ? "model not found or not available to this key or region"
          : error.status === 400 || error.status === 403
            ? "key rejected, or the model is not available on this tier or region"
            : "Gemini service error";
    console.error(`Failed: HTTP ${error.status} (${hint}).`);
  } else {
    console.error(
      `Failed: ${error instanceof Error ? error.name : "unknown error"} (network or timeout).`,
    );
  }
  process.exit(1);
}
