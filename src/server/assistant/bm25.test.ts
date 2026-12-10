import { describe, expect, it } from "vitest";
import { buildIndex, idf, scoreAll, stem, tokenize } from "./bm25";

describe("tokenize", () => {
  it("lowercases, splits on non-letters, drops stop words and folds plurals", () => {
    expect(tokenize("Which TREES need attention?")).toEqual(["tree", "need", "attention"]);
    expect(tokenize("EGX-T-W4NZ2A")).toEqual(["egx", "w4nz2a"]);
    expect(tokenize("Nurseries, glasses, species")).toEqual(["nursery", "glasse", "specy"]);
  });

  it("stems only plain words longer than three letters", () => {
    expect(stem("gas")).toBe("gas");
    expect(stem("grass")).toBe("grass");
    expect(stem("status")).toBe("status");
    expect(stem("1970s")).toBe("1970s");
  });
});

describe("Okapi BM25 (k1 = 1.2, b = 0.75)", () => {
  // d1 = 2 terms, d2 = 3 terms, d3 = 2 terms, so avgdl = 7/3.
  const index = buildIndex(["apple banana", "apple apple cherry", "cherry date"]);

  it("uses the non-negative IDF ln(1 + (N − n + 0.5) / (n + 0.5))", () => {
    expect(idf(index, "apple")).toBeCloseTo(Math.log(1.6), 10);
    expect(idf(index, "kiwi")).toBeCloseTo(Math.log(8), 10);
  });

  it("matches hand-computed scores", () => {
    const [d1, d2, d3] = scoreAll(index, "apple");
    // d1: 0.470004 × 2.2 / (1 + 1.2 × 0.892857) = 0.499176
    expect(d1?.score).toBeCloseTo(0.499176, 5);
    // d2: 0.470004 × 4.4 / (2 + 1.2 × 1.214286) = 0.598187
    expect(d2?.score).toBeCloseTo(0.598187, 5);
    expect(d3?.score).toBe(0);
  });

  it("reports IDF-weighted coverage of the query", () => {
    const [d1] = scoreAll(index, "apple kiwi");
    expect(d1?.coverage).toBeCloseTo(Math.log(1.6) / (Math.log(1.6) + Math.log(8)), 10);
    expect(scoreAll(index, "the of and")[0]?.coverage).toBe(0);
  });
});
