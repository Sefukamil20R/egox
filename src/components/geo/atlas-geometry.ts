/**
 * Projected SVG geometry for Ethiopia, computed once at module load from the
 * Natural Earth data in src/config/ethiopia-geo.json. Every atlas, thumbnail
 * and marker shares this projection, so points always line up with the land.
 */
import { ETHIOPIA_BOUNDS, ETHIOPIA_GEO } from "@/config/ethiopia";
import { createProjection, type LatLng } from "@/domain/geo";

export const ATLAS_WIDTH = 1000;
const projection = createProjection(ETHIOPIA_BOUNDS, ATLAS_WIDTH, 12);
export const ATLAS_HEIGHT = Math.round(projection.height);

export function projectPoint(location: LatLng) {
  return projection.project(location);
}

function toPath(points: [number, number][], close: boolean) {
  const d = points
    .map(([longitude, latitude], index) => {
      const { x, y } = projection.project({ latitude, longitude });
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join("");
  return close ? `${d}Z` : d;
}

export const COUNTRY_PATH = toPath(ETHIOPIA_GEO.ring, true);
export const REGION_PATHS = ETHIOPIA_GEO.regions.map((region) => ({
  name: region.name,
  d: region.polygons.flatMap((polygon) => polygon.map((ring) => toPath(ring, true))).join(""),
}));
export const LAKE_PATHS = ETHIOPIA_GEO.lakes.map((lake) => toPath(lake.ring, true));
export const RIVER_PATHS = ETHIOPIA_GEO.rivers.map((river) => ({
  d: toPath(river.line, false),
  major: river.rank <= 5,
}));

/** Percent position of a point inside the atlas viewBox, for HTML overlays. */
export function atlasPercent(location: LatLng) {
  const { x, y } = projection.project(location);
  return { left: (x / ATLAS_WIDTH) * 100, top: (y / ATLAS_HEIGHT) * 100 };
}
