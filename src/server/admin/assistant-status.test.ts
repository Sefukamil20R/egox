import { describe, expect, it } from "vitest";
import { isOlderGeminiGeneration } from "./assistant-status";

describe("isOlderGeminiGeneration", () => {
  it("flags Gemini 1.x and 2.x models, which Google is retiring", () => {
    expect(isOlderGeminiGeneration("gemini-2.5-flash-lite")).toBe(true);
    expect(isOlderGeminiGeneration("models/gemini-1.5-flash")).toBe(true);
    expect(isOlderGeminiGeneration("gemini-3.5-flash-lite")).toBe(false);
  });
});
