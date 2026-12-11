/**
 * Which Ethiopian region a point falls in, from the OpenStreetMap boundaries
 * the map draws (`public/geo/ethiopia-admin.geojson`). Pure: callers pass the
 * boundary features, so the browser never needs the boundary file.
 */
import type { LatLng } from "./geo";

type Position = [number, number];

export type RegionFeature = {
  properties: { level: string; name: string };
  geometry: { coordinates: Position[][][] };
};

function inRing([x, y]: Position, ring: Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function inFeature(point: Position, feature: RegionFeature): boolean {
  return feature.geometry.coordinates.some(
    ([outer, ...holes]) => inRing(point, outer!) && !holes.some((hole) => inRing(point, hole)),
  );
}

/** Names of the regions containing the point (normally one; none outside Ethiopia). */
export function regionsAt(features: RegionFeature[], { latitude, longitude }: LatLng): string[] {
  return features
    .filter((feature) => feature.properties.level === "region")
    .filter((feature) => inFeature([longitude, latitude], feature))
    .map((feature) => feature.properties.name);
}

export type RegionCheck = { ok: true } | { ok: false; actual: string | null; message: string };

/** Whether a point lies inside the region a record names, with a message saying where it is instead. */
export function checkRegion(features: RegionFeature[], point: LatLng, region: string): RegionCheck {
  const found = regionsAt(features, point);
  if (found.includes(region)) return { ok: true };
  const actual = found[0] ?? null;
  return {
    ok: false,
    actual,
    message: actual
      ? `These coordinates are in ${actual}, not ${region}.`
      : "These coordinates are outside Ethiopia's regional boundaries.",
  };
}
