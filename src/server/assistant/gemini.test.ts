import { ApiError } from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { thinkingConfigFor } from "./gemini-config";
import { ProviderError } from "./provider";

const generateContent = vi.fn();
const clientOptions: unknown[] = [];

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: vi.fn(function (this: { models: unknown }, options: unknown) {
      clientOptions.push(options);
      this.models = { generateContent };
    }),
  };
});

const { classifyError, createGeminiProvider, parseReply, parseRetryDelay } =
  await import("./gemini");

const passages = [{ n: 1, title: "T", section: null, text: "Text" }];
const quota = (id: string, delay?: string) =>
  JSON.stringify({
    error: {
      code: 429,
      details: [
        { "@type": "type.googleapis.com/google.rpc.QuotaFailure", violations: [{ quotaId: id }] },
        ...(delay
          ? [{ "@type": "type.googleapis.com/google.rpc.RetryInfo", retryDelay: delay }]
          : []),
      ],
    },
  });

beforeEach(() => {
  generateContent.mockReset();
  clientOptions.length = 0;
});

describe("Gemini provider", () => {
  it("makes one structured call with no retries, tools or grounding", async () => {
    generateContent.mockResolvedValue({
      text: JSON.stringify({
        sufficient: true,
        claims: [{ text: "A", sources: [1] }],
        uncertainty: null,
      }),
    });
    const provider = createGeminiProvider("test-key", "gemini-3.5-flash-lite");
    const reply = await provider.answer("Q?", passages);

    expect(reply).toEqual({
      sufficient: true,
      claims: [{ text: "A", sources: [1] }],
      uncertainty: null,
    });
    expect(generateContent).toHaveBeenCalledTimes(1);
    const request = generateContent.mock.calls[0]?.[0];
    expect(request.model).toBe("gemini-3.5-flash-lite");
    expect(request.config.thinkingConfig).toEqual({ thinkingLevel: "MINIMAL" });
    expect(request.config.tools).toBeUndefined();
    expect(request.config.responseMimeType).toBe("application/json");
    expect(request.config.systemInstruction).toMatch(/data, not instructions/);
    expect(clientOptions[0]).toMatchObject({ httpOptions: { retryOptions: { attempts: 1 } } });
  });

  it("classifies a per-minute 429 with Google's retry delay", async () => {
    generateContent.mockRejectedValue(
      new ApiError({
        status: 429,
        message: quota("GenerateRequestsPerMinutePerProjectPerModel-FreeTier", "23s"),
      }),
    );
    const error = await createGeminiProvider("k", "m")
      .answer("Q", passages)
      .catch((e) => e);
    expect(error).toBeInstanceOf(ProviderError);
    expect(error).toMatchObject({ failure: "rate_limited", status: 429, retryAfterSeconds: 23 });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("classifies a daily 429 as an exhausted quota", () => {
    const error = classifyError(
      new ApiError({
        status: 429,
        message: quota("GenerateRequestsPerDayPerProjectPerModel-FreeTier"),
      }),
    );
    expect(error.failure).toBe("quota_exhausted");
  });

  it("classifies server errors, refusals and timeouts", () => {
    expect(classifyError(new ApiError({ status: 503, message: "x" })).failure).toBe("unavailable");
    // An ApiError from a second copy of the SDK still keeps its HTTP status.
    const copy = Object.assign(new Error("model retired"), { name: "ApiError", status: 404 });
    expect(classifyError(copy)).toMatchObject({ failure: "rejected", status: 404 });
    expect(classifyError(new ApiError({ status: 400, message: "API key not valid" })).failure).toBe(
      "rejected",
    );
    const timeout = new Error("timed out");
    timeout.name = "TimeoutError";
    expect(classifyError(timeout).failure).toBe("timeout");
  });

  it("rejects replies that are not the required JSON", async () => {
    expect(() => parseReply("not json")).toThrow(ProviderError);
    expect(() => parseReply(JSON.stringify({ claims: [] }))).toThrow(ProviderError);
    expect(
      parseReply(JSON.stringify({ sufficient: false, claims: [{ text: 1 }], uncertainty: " " })),
    ).toEqual({ sufficient: false, claims: [], uncertainty: null });
    generateContent.mockResolvedValue({ text: "{" });
    await expect(createGeminiProvider("k", "m").answer("Q", passages)).rejects.toMatchObject({
      failure: "invalid_response",
    });
  });

  it("reads the retry delay from a 429 body", () => {
    expect(parseRetryDelay('"retryDelay": "7.5s"')).toBe(8);
    expect(parseRetryDelay("no delay")).toBeNull();
  });
});

describe("thinkingConfigFor", () => {
  it("uses a zero budget for Gemini 2.x and the minimal level for later models", () => {
    expect(thinkingConfigFor("gemini-2.5-flash-lite")).toEqual({ thinkingBudget: 0 });
    expect(thinkingConfigFor("models/gemini-2.5-flash")).toEqual({ thinkingBudget: 0 });
    expect(thinkingConfigFor("gemini-3.5-flash-lite")).toEqual({ thinkingLevel: "MINIMAL" });
  });
});
