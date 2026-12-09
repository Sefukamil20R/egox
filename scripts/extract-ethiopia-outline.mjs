#!/usr/bin/env node
/**
 * Extracts and simplifies Ethiopia's outline from Natural Earth (public domain).
 *
 * Usage:
 *   node scripts/extract-ethiopia-outline.mjs <path-to-ne_50m_admin_0_countries.geojson>
 *
 * Source file: https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
 * Output: src/config/ethiopia-outline.json ([longitude, latitude] pairs, 3 decimals)
 *
 * The 1:50m outline (302 vertices) is simplified with Ramer–Douglas–Peucker at
 * 0.02° (about 2 km), which keeps the silhouette accurate at hero and map-overlay
 * sizes while keeping the committed file small. The 1:110m outline (59 vertices)
 * was too coarse at those sizes.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const TOLERANCE_DEGREES = 0.02;
const input = process.argv[2];
if (!input) {
  console.error(
    "Usage: node scripts/extract-ethiopia-outline.mjs <ne_50m_admin_0_countries.geojson>",
  );
  process.exit(1);
}

const collection = JSON.parse(readFileSync(input, "utf8"));
const feature = collection.features.find((f) => f.properties?.ADM0_A3 === "ETH");
if (!feature || feature.geometry.type !== "Polygon") {
  throw new Error("Expected a single Polygon feature for ADM0_A3 = ETH");
}

function perpendicularDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function simplify(points, tolerance) {
  if (points.length < 3) return points;
  let maxDistance = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = perpendicularDistance(points[i], points[0], points.at(-1));
    if (distance > maxDistance) {
      maxDistance = distance;
      index = i;
    }
  }
  if (maxDistance <= tolerance) return [points[0], points.at(-1)];
  const left = simplify(points.slice(0, index + 1), tolerance);
  const right = simplify(points.slice(index), tolerance);
  return [...left.slice(0, -1), ...right];
}

const ring = feature.geometry.coordinates[0];
const simplified = simplify(ring, TOLERANCE_DEGREES).map(([lon, lat]) => [
  Math.round(lon * 1000) / 1000,
  Math.round(lat * 1000) / 1000,
]);

const output = {
  source: "Natural Earth, Admin 0 – Countries, 1:50m (ne_50m_admin_0_countries)",
  sourceUrl: "https://www.naturalearthdata.com/downloads/50m-cultural-vectors/",
  license: "Public domain (https://www.naturalearthdata.com/about/terms-of-use/)",
  accessedAt: "2026-12-09",
  processing: `Ethiopia (ADM0_A3=ETH) exterior ring, Ramer–Douglas–Peucker simplified at ${TOLERANCE_DEGREES}°, rounded to 3 decimals`,
  note: "Illustrative outline for orientation only; not an authoritative boundary.",
  originalVertexCount: ring.length,
  ring: simplified,
};

const outPath = fileURLToPath(new URL("../src/config/ethiopia-outline.json", import.meta.url));
writeFileSync(outPath, `${JSON.stringify(output)}\n`);
console.log(`Wrote ${simplified.length} vertices (from ${ring.length}) to ${outPath}`);
