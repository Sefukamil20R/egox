/**
 * Ethiopia-specific configuration. Keeping it in one module is the "Ethiopia
 * first, adaptable later" boundary: the rest of the app reads regions, bounds
 * and the outline from here instead of hard-coding them.
 */
import type { Bounds } from "@/domain/geo";
import outline from "./ethiopia-outline.json";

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

export const ETHIOPIA_OUTLINE = {
  /** Exterior ring as [longitude, latitude] pairs. */
  ring: outline.ring as [number, number][],
  source: outline.source,
  /** Short credit for display. */
  credit: "Natural Earth, Admin 0 – Countries (1:50m)",
  sourceUrl: outline.sourceUrl,
  license: outline.license,
  note: outline.note,
};
