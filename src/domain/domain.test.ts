import { describe, expect, it } from "vitest";
import { formatCalendarDate, isCalendarDate, todayCalendarDate } from "./calendar-date";
import { createProjection, distanceKm, formatCoordinates, isWithinBounds } from "./geo";
import { generateTreePublicId, isTreePublicId, slugify } from "./identifiers";
import { monitoringEventInputSchema, projectInputSchema, treeInputSchema } from "./schemas";

describe("calendar dates", () => {
  it("accepts real dates and rejects impossible ones", () => {
    expect(isCalendarDate("2024-02-29")).toBe(true);
    expect(isCalendarDate("2025-02-29")).toBe(false);
    expect(isCalendarDate("2024-13-01")).toBe(false);
    expect(isCalendarDate("2024-1-01")).toBe(false);
    expect(isCalendarDate("12/07/2024")).toBe(false);
  });

  it("formats without timezone drift", () => {
    expect(formatCalendarDate("2024-07-12")).toBe("12 Jul 2024");
    expect(formatCalendarDate("2024-07-12", "month")).toBe("Jul 2024");
    expect(todayCalendarDate(new Date("2026-12-09T23:59:00Z"))).toBe("2026-12-09");
  });
});

describe("tree public IDs", () => {
  it("generates the EGX-T-XXXXXX Crockford format", () => {
    for (let i = 0; i < 200; i++) expect(isTreePublicId(generateTreePublicId())).toBe(true);
  });

  it("maps random bytes onto the alphabet without ambiguous letters", () => {
    const id = generateTreePublicId(() => new Uint8Array([0, 31, 32, 18, 21, 255]));
    expect(id).toBe("EGX-T-0Z0JNZ");
    expect(isTreePublicId("EGX-T-ILOU00")).toBe(false);
  });
});

describe("slugify", () => {
  it("produces lowercase hyphenated ASCII", () => {
    expect(slugify("  Lake Tana — Shoreline Buffer!  ")).toBe("lake-tana-shoreline-buffer");
    expect(slugify("Café Ägroforestry")).toBe("cafe-agroforestry");
  });
});

describe("geo", () => {
  it("computes great-circle distances", () => {
    // Addis Ababa to Hawassa is roughly 220 km in a straight line.
    const km = distanceKm(
      { latitude: 9.03, longitude: 38.74 },
      { latitude: 7.05, longitude: 38.47 },
    );
    expect(km).toBeGreaterThan(210);
    expect(km).toBeLessThan(230);
  });

  it("projects the bounds corners onto the SVG frame", () => {
    const bounds = { minLat: 3, maxLat: 15, minLng: 33, maxLng: 48 };
    const projection = createProjection(bounds, 400, 10);
    expect(projection.project({ latitude: 15, longitude: 33 })).toEqual({ x: 10, y: 10 });
    const corner = projection.project({ latitude: 3, longitude: 48 });
    expect(corner.x).toBeCloseTo(390);
    expect(corner.y).toBeCloseTo(projection.height - 10);
    expect(isWithinBounds({ latitude: 9, longitude: 40 }, bounds)).toBe(true);
  });

  it("formats coordinates with hemispheres", () => {
    expect(formatCoordinates({ latitude: 6.6, longitude: 38.42 })).toBe("6.60° N, 38.42° E");
  });
});

describe("input schemas", () => {
  const validProject = {
    name: "Test Canopy",
    summary: "A sufficiently long project summary text.",
    description: "A description that is long enough to satisfy the minimum length rule.",
    category: "reforestation",
    status: "planned",
    region: "Oromia",
    locality: "Near Jimma",
    latitude: 7.68,
    longitude: 36.79,
  };

  it("accepts a valid project", () => {
    expect(projectInputSchema.safeParse(validProject).success).toBe(true);
  });

  it("rejects coordinates outside Ethiopia with a helpful message", () => {
    const result = projectInputSchema.safeParse({ ...validProject, latitude: 20 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/within Ethiopia/);
  });

  it("rejects an end date before the start date, on the end date field", () => {
    const result = projectInputSchema.safeParse({
      ...validProject,
      startDate: "2025-06-01",
      endDate: "2025-05-01",
    });
    expect(result.error?.issues[0]?.path).toEqual(["endDate"]);
  });

  it("rejects unknown regions and statuses", () => {
    expect(projectInputSchema.safeParse({ ...validProject, region: "Atlantis" }).success).toBe(
      false,
    );
    expect(projectInputSchema.safeParse({ ...validProject, status: "archived" }).success).toBe(
      false,
    );
  });

  it("refuses contact details in contributor names", () => {
    const tree = {
      species: "Cordia africana",
      plantedOn: "2024-06-28",
      region: "Sidama",
      locality: "Near Aleta Wondo",
      latitude: 6.6,
      longitude: 38.42,
      status: "planted",
    };
    expect(treeInputSchema.safeParse({ ...tree, contributorName: "Youth Circle" }).success).toBe(
      true,
    );
    expect(treeInputSchema.safeParse({ ...tree, contributorName: "a@b.com" }).success).toBe(false);
    expect(treeInputSchema.safeParse({ ...tree, contributorName: "Call 0911223344" }).success).toBe(
      false,
    );
  });

  it("validates monitoring observations", () => {
    const event = {
      observedOn: "2025-01-01",
      condition: "healthy",
      note: "Looks good.",
      recordedBy: "Monitor",
    };
    expect(monitoringEventInputSchema.safeParse(event).success).toBe(true);
    expect(
      monitoringEventInputSchema.safeParse({ ...event, observedOn: "2025-02-30" }).success,
    ).toBe(false);
  });
});
