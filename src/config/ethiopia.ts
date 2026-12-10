/**
 * Ethiopia-specific configuration. Keeping it in one module is the "Ethiopia
 * first, adaptable later" boundary: the rest of the app reads regions, bounds
 * and the outline from here instead of hard-coding them.
 */
import type { Bounds } from "@/domain/geo";
import geo from "./ethiopia-geo.json";

/**
 * Regional states and chartered cities following the August 2023 division of
 * the former SNNPR into South Ethiopia and Central Ethiopia regions.
 */
export const ETHIOPIA_REGIONS = [
  "Addis Ababa",
  "Afar",
  "Amhara",
  "Benishangul-Gumuz",
  "Central Ethiopia",
  "Dire Dawa",
  "Gambela",
  "Harari",
  "Oromia",
  "Sidama",
  "Somali",
  "South Ethiopia",
  "South West Ethiopia Peoples'",
  "Tigray",
] as const;
export type EthiopiaRegion = (typeof ETHIOPIA_REGIONS)[number];

export const CHARTERED_CITIES: readonly EthiopiaRegion[] = ["Addis Ababa", "Dire Dawa"];

/** Bounding box of the Natural Earth outline, rounded outward. */
export const ETHIOPIA_BOUNDS: Bounds = { minLat: 3.4, maxLat: 14.9, minLng: 33.0, maxLng: 48.0 };

type Position = [longitude: number, latitude: number];

/**
 * Overview geography for the SVG atlas, built by scripts/build-ethiopia-geo.mts:
 * national outline and regions from OpenStreetMap (© OpenStreetMap
 * contributors, ODbL), lakes and rivers from Natural Earth (public domain).
 * The interactive map loads the detailed boundaries from
 * public/geo/ethiopia-admin.geojson.
 */
export const ETHIOPIA_GEO = {
  ring: geo.ring as Position[],
  regions: geo.regions as { name: string; polygons: Position[][][] }[],
  lakes: geo.lakes as { name: string | null; ring: Position[] }[],
  rivers: geo.rivers as { name: string | null; rank: number; line: Position[] }[],
};

/** Served path of the detailed boundary layers used by the interactive map. */
export const ETHIOPIA_ADMIN_GEOJSON_PATH = "/geo/ethiopia-admin.geojson";
