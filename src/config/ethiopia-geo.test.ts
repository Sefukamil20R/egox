/**
 * Guards location accuracy: every stored project and tree must fall inside
 * the Ethiopian region it names, using the OpenStreetMap boundaries the map
 * draws. A mistyped coordinate or region fails here, not on the map.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEED_PROJECTS, SEED_TREES } from "@/server/db/seed-data";
import { checkRegion, type RegionFeature, regionsAt as regionsAtPoint } from "@/domain/regions";
import { ETHIOPIA_REGIONS } from "./ethiopia";

const admin = JSON.parse(
  readFileSync(new URL("../../public/geo/ethiopia-admin.geojson", import.meta.url), "utf8"),
) as { features: RegionFeature[] };

const regions = admin.features.filter((feature) => feature.properties.level === "region");
const regionsAt = (latitude: number, longitude: number) =>
  regionsAtPoint(admin.features, { latitude, longitude });

describe("Ethiopia boundaries", () => {
  it("has one boundary for each region in the domain model", () => {
    expect(regions.map((region) => region.properties.name).sort()).toEqual(
      [...ETHIOPIA_REGIONS].sort(),
    );
  });

  it.each(SEED_PROJECTS.map((p) => [p.slug, p] as const))(
    "project %s lies inside its region",
    (_slug, project) => {
      expect(regionsAt(project.latitude, project.longitude)).toEqual([project.region]);
    },
  );

  it.each(SEED_TREES.map((t) => [t.publicId, t] as const))(
    "tree %s lies inside its region",
    (_id, tree) => {
      expect(regionsAt(tree.latitude, tree.longitude)).toEqual([tree.region]);
    },
  );

  it("explains where a point falls when it is outside the named region", () => {
    // Central Addis Ababa.
    const point = { latitude: 9.03, longitude: 38.75 };
    expect(checkRegion(admin.features, point, "Addis Ababa")).toEqual({ ok: true });
    expect(checkRegion(admin.features, point, "Sidama")).toEqual({
      ok: false,
      actual: "Addis Ababa",
      message: "These coordinates are in Addis Ababa, not Sidama.",
    });
    // Gulf of Aden, inside the bounding box but outside every region.
    expect(
      checkRegion(admin.features, { latitude: 11.9, longitude: 44.5 }, "Somali"),
    ).toMatchObject({
      ok: false,
      actual: null,
    });
  });
});
