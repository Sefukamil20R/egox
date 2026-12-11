import { describe, expect, it } from "vitest";
import type { MonitoringEvent } from "./records";
import { PITH, ringPath, ringSeed, visitRings } from "./visit-rings";

const visit = (id: string, observedOn: string, condition: MonitoringEvent["condition"]) =>
  ({ id, treeId: "t", observedOn, condition, note: "", recordedBy: "" }) as MonitoringEvent;

describe("visitRings", () => {
  it("draws one ring per visit, oldest at the centre, newest on the outside", () => {
    const rings = visitRings("2024-01-01", [
      visit("c", "2026-01-01", "healthy"),
      visit("a", "2024-01-01", "planted"),
      visit("b", "2025-01-01", "establishing"),
    ]);
    expect(rings.map((r) => r.id)).toEqual(["a", "b", "c"]);
    expect(rings[0]!.radius).toBeCloseTo(PITH);
    expect(rings.at(-1)!.radius).toBeCloseTo(1);
    expect(rings[1]!.radius).toBeGreaterThan(rings[0]!.radius);
  });

  it("spaces rings by time since planting", () => {
    const rings = visitRings("2024-01-01", [
      visit("a", "2024-03-01", "establishing"),
      visit("b", "2024-04-01", "establishing"),
      visit("c", "2026-01-01", "healthy"),
    ]);
    const firstGap = rings[1]!.radius - rings[0]!.radius;
    const secondGap = rings[2]!.radius - rings[1]!.radius;
    expect(secondGap).toBeGreaterThan(firstGap);
  });

  it("keeps visits on the same day apart, and handles no visits", () => {
    const rings = visitRings("2024-01-01", [
      visit("a", "2024-01-01", "planted"),
      visit("b", "2024-01-01", "planted"),
    ]);
    expect(rings[1]!.radius).toBeGreaterThan(rings[0]!.radius);
    expect(visitRings("2024-01-01", [])).toEqual([]);
  });
});

describe("ring shape", () => {
  it("is stable for a tree and closes its path", () => {
    expect(ringSeed("EGX-T-W4NZ2A")).toBe(ringSeed("EGX-T-W4NZ2A"));
    expect(ringSeed("EGX-T-W4NZ2A")).not.toBe(ringSeed("EGX-T-7JP2KQ"));
    expect(ringPath(50, 50, 20, 0.3)).toMatch(/^M.*Z$/);
  });
});
