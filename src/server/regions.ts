import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { LatLng } from "@/domain/geo";
import { checkRegion, type RegionCheck, type RegionFeature } from "@/domain/regions";

let features: Promise<RegionFeature[]> | undefined;

/** The regional boundaries the map draws, read once per server process. */
function loadRegions(): Promise<RegionFeature[]> {
  features ??= readFile(join(process.cwd(), "public/geo/ethiopia-admin.geojson"), "utf8").then(
    (text) => (JSON.parse(text) as { features: RegionFeature[] }).features,
  );
  return features;
}

/** Server-side check that a record's coordinates fall inside the region it names. */
export async function verifyRegion(point: LatLng, region: string): Promise<RegionCheck> {
  return checkRegion(await loadRegions(), point, region);
}
