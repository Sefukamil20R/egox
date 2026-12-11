import { describe, expect, it } from "vitest";
import {
  countActiveFilters,
  hasActiveFilters,
  parseProjectFilters,
  projectFiltersToQueryString,
  toLikePattern,
} from "./project-filters";
import { parseDirectoryView, withDirectoryView } from "./directory-view";
import {
  emptyTreeRegisterMessage,
  projectStartLabel,
  projectTimeline,
  treeCountLabel,
} from "./project-copy";
import type { Project } from "./records";
import { rankRelatedProjects } from "./related-projects";

describe("parseProjectFilters", () => {
  it("accepts known values", () => {
    expect(
      parseProjectFilters({
        q: "  lake   tana ",
        category: "agroforestry",
        status: "paused",
        region: "Oromia",
      }),
    ).toEqual({ query: "lake tana", category: "agroforestry", status: "paused", region: "Oromia" });
  });

  it("drops unknown, empty and malformed values instead of failing", () => {
    expect(
      parseProjectFilters({ q: "   ", category: "mining", status: "", region: "Atlantis" }),
    ).toEqual({});
  });

  it("uses the first value when a parameter is repeated", () => {
    expect(parseProjectFilters({ category: ["reforestation", "agroforestry"] })).toEqual({
      category: "reforestation",
    });
  });

  it("caps the query length", () => {
    expect(parseProjectFilters({ q: "a".repeat(500) }).query).toHaveLength(80);
  });

  it("round-trips through the query string in a stable order", () => {
    const filters = { region: "Sidama" as const, query: "coffee", status: "in_progress" as const };
    const qs = projectFiltersToQueryString(filters);
    expect(qs).toBe("?q=coffee&status=in_progress&region=Sidama");
    expect(parseProjectFilters(Object.fromEntries(new URLSearchParams(qs)))).toEqual(filters);
    expect(projectFiltersToQueryString({})).toBe("");
  });

  it("counts active filters separately from the text query", () => {
    expect(countActiveFilters({ query: "x", status: "planned" })).toBe(1);
    expect(hasActiveFilters({ query: "x" })).toBe(true);
    expect(hasActiveFilters({})).toBe(false);
  });

  it("escapes LIKE wildcards", () => {
    // Each of %, _ and \ gains a backslash; the pattern is wrapped in %.
    expect(toLikePattern(String.raw`50%_off\x`)).toBe(String.raw`%50\%\_off\\x%`);
  });
});

describe("project copy", () => {
  it("phrases the start as past or upcoming relative to today", () => {
    expect(projectStartLabel({ startDate: "2024-06-15" }, "2026-12-11")).toBe("since Jun 2024");
    expect(projectStartLabel({ startDate: "2027-07-01" }, "2026-12-11")).toBe("starts Jul 2027");
    expect(projectStartLabel({ startDate: "2026-12-11" }, "2026-12-11")).toBe("since Dec 2026");
    expect(projectStartLabel({ startDate: null }, "2026-12-11")).toBeNull();
  });

  const base = {
    category: "reforestation",
    status: "in_progress",
    startDate: "2024-06-01",
    endDate: null,
  } as const;

  it("labels tree counts by what the project does", () => {
    expect(treeCountLabel(base, 1)).toBe("1 tree recorded");
    expect(treeCountLabel(base, 3)).toBe("3 trees recorded");
    expect(treeCountLabel({ ...base, category: "clean_energy" }, 0)).toBe("No tree planting");
    expect(treeCountLabel({ ...base, status: "planned" }, 0)).toBe("Planting not yet started");
    expect(treeCountLabel(base, 0)).toBe("No trees recorded yet");
  });

  it("explains an empty tree register", () => {
    expect(emptyTreeRegisterMessage({ ...base, startDate: "2027-06-15" }, "2026-12-09")).toMatch(
      /scheduled to begin on 15 Jun 2027/,
    );
    expect(
      emptyTreeRegisterMessage({ ...base, category: "climate_education" }, "2026-12-09"),
    ).toMatch(/without planting trees/);
  });

  it("phrases dates relative to today", () => {
    expect(projectTimeline({ ...base, endDate: "2027-01-01" }, "2026-12-09")).toEqual([
      { term: "Started", value: "1 Jun 2024" },
      { term: "Scheduled end", value: "1 Jan 2027" },
    ]);
    expect(projectTimeline({ ...base, startDate: "2027-06-15" }, "2026-12-09")[0]?.term).toBe(
      "Scheduled start",
    );
  });
});

describe("rankRelatedProjects", () => {
  const make = (
    id: string,
    category: Project["category"],
    region: Project["region"],
    latitude: number,
  ): Project => ({
    id,
    slug: id,
    published: true,
    name: id,
    summary: "",
    description: "",
    category,
    status: "in_progress",
    region,
    locality: "",
    latitude,
    longitude: 38,
    startDate: null,
    endDate: null,
    createdAt: "",
    updatedAt: "",
  });

  it("prefers shared category, then shared region, then distance, and excludes itself", () => {
    const self = make("self", "agroforestry", "Sidama", 6.6);
    const ranked = rankRelatedProjects(self, [
      self,
      make("far-same-category", "agroforestry", "Oromia", 12),
      make("same-region", "reforestation", "Sidama", 6.7),
      make("near-other", "clean_energy", "Oromia", 6.65),
      make("both", "agroforestry", "Sidama", 7),
    ]);
    expect(ranked.map((p) => p.id)).toEqual(["both", "far-same-category", "same-region"]);
  });
});

describe("directory view", () => {
  it("defaults to the split view and ignores unknown values", () => {
    expect(parseDirectoryView(undefined)).toBe("split");
    expect(parseDirectoryView("map")).toBe("map");
    expect(parseDirectoryView(["list", "map"])).toBe("list");
    expect(parseDirectoryView("satellite")).toBe("split");
  });

  it("adds the view to a query string only when it is not the default", () => {
    expect(withDirectoryView("", "split")).toBe("");
    expect(withDirectoryView("", "map")).toBe("?view=map");
    expect(withDirectoryView("?status=paused", "list")).toBe("?status=paused&view=list");
  });
});
