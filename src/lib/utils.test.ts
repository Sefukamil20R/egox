import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("keeps brand font sizes alongside text colours", () => {
    expect(cn("text-display-lg font-semibold", "text-ink")).toBe(
      "text-display-lg font-semibold text-ink",
    );
    expect(cn("text-lede text-mint")).toBe("text-lede text-mint");
  });

  it("still resolves conflicts within the same group", () => {
    expect(cn("text-display-lg", "text-display-md")).toBe("text-display-md");
    expect(cn("text-ink", "text-white")).toBe("text-white");
  });
});
