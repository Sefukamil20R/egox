/**
 * Guards location accuracy: every stored project and tree must fall inside
 * the Ethiopian region it names, using the OpenStreetMap boundaries the map
 * draws. A mistyped coordinate or region fails here, not on the map.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SEED_PROJECTS, SEED_TREES } from "@/server/db/seed-data";
import { ETHIOPIA_REGIONS } from "./ethiopia";

type Position = [number, number];
type Feature = {
  properties: { level: string; name: string };
  geometry: { coordinates: Position[][][] };
};

const admin = JSON.parse(
  readFileSync(new URL("../../public/geo/ethiopia-admin.geojson", import.meta.url), "utf8"),
) as { features: Feature[] };

function inRing([x, y]: Position, ring: Position[]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inFeature(point: Position, feature: Feature) {
  return feature.geometry.coordinates.some(
    ([outer, ...holes]) => inRing(point, outer!) && !holes.some((hole) => inRing(point, hole)),
  );
}

const regions = admin.features.filter((feature) => feature.properties.level === "region");

function regionsAt(latitude: number, longitude: number) {
  return regions
    .filter((region) => inFeature([longitude, latitude], region))
    .map((region) => region.properties.name);
}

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
});
