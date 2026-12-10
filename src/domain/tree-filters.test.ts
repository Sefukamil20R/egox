import { describe, expect, it } from "vitest";
import { normalizeTreePublicId } from "./identifiers";
import { hasActiveTreeFilters, parseTreeFilters, treeFiltersToQueryString } from "./tree-filters";

describe("tree filters", () => {
  it("parse known values and drop unknown or malformed ones", () => {
    expect(
      parseTreeFilters({
        q: "  cordia   africana ",
        status: "healthy",
        region: "Sidama",
        project: "sidama-shade-coffee-agroforestry",
      }),
    ).toEqual({
      query: "cordia africana",
      status: "healthy",
      region: "Sidama",
      project: "sidama-shade-coffee-agroforestry",
    });
    expect(
      parseTreeFilters({ status: "thriving", region: "Atlantis", project: "../etc", q: "   " }),
    ).toEqual({});
    expect(parseTreeFilters({ status: ["lost", "healthy"] })).toEqual({ status: "lost" });
  });

  it("round-trip through a stable query string", () => {
    const filters = parseTreeFilters({ project: "a-b", q: "EGX", status: "lost" });
    expect(treeFiltersToQueryString(filters)).toBe("?q=EGX&status=lost&project=a-b");
    expect(
      parseTreeFilters(Object.fromEntries(new URLSearchParams("q=EGX&status=lost&project=a-b"))),
    ).toEqual(filters);
    expect(treeFiltersToQueryString({})).toBe("");
    expect(hasActiveTreeFilters({})).toBe(false);
    expect(hasActiveTreeFilters({ region: "Oromia" })).toBe(true);
  });

  it("cap the search length", () => {
    expect(parseTreeFilters({ q: "x".repeat(200) }).query).toHaveLength(80);
  });
});

describe("tree ID normalisation", () => {
  it("accepts IDs as people type them", () => {
    expect(normalizeTreePublicId("EGX-T-W4NZ2A")).toBe("EGX-T-W4NZ2A");
    expect(normalizeTreePublicId(" egx-t-w4nz2a ")).toBe("EGX-T-W4NZ2A");
    // Crockford base32 reads O as 0 and I or L as 1.
    expect(normalizeTreePublicId("EGX-T-7JP2KO")).toBe("EGX-T-7JP2K0");
    expect(normalizeTreePublicId("egx-t-l1i0o0")).toBe("EGX-T-111000");
  });

  it("rejects anything that cannot be a tree ID", () => {
    for (const raw of [
      "",
      "EGX-T-W4NZ2",
      "EGX-T-W4NZ2AA",
      "EGX-P-W4NZ2A",
      "EGX-T-W4NZ2U",
      "../x",
    ]) {
      expect(normalizeTreePublicId(raw)).toBeNull();
    }
  });
});
