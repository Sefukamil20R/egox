/**
 * Builds E-GOX's local geography for Ethiopia.
 *
 * Inputs (in the directory passed as the first argument):
 *   adm4.json  OpenStreetMap regions (admin_level=4), Overpass "out geom" JSON
 *   adm5.json  OpenStreetMap zones (admin_level=5), optional
 *   ne_10m_lakes.geojson, ne_10m_rivers_lake_centerlines.geojson  Natural Earth 1:10m
 *
 * Outputs:
 *   src/config/ethiopia-geo.json      compact geometry for the SVG overview atlas
 *   public/geo/ethiopia-admin.geojson regions, zones and national outline for the map
 *
 * Licences: OpenStreetMap data is © OpenStreetMap contributors, ODbL 1.0
 * (attribution shown on the map and in About → Maps and credits). Natural
 * Earth is public domain.
 *
 * Topology: neighbouring regions share the same OSM border ways. Each way is
 * simplified once, before rings are assembled, so shared borders stay
 * identical and no gaps or overlaps appear between regions. The national
 * border is the set of ways used by exactly one region.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Pt = [number, number];
type OsmWay = { type: "way"; ref: number; role: string; geometry?: { lat: number; lon: number }[] };
type OsmRelation = { id: number; tags: Record<string, string>; members: OsmWay[] };

const dir = process.argv[2];
if (!dir) throw new Error("Pass the directory with the source files");
const readJson = (name: string) => JSON.parse(readFileSync(join(dir, name), "utf8"));

// ---------- geometry helpers ----------
function perpDist([x, y]: Pt, [x1, y1]: Pt, [x2, y2]: Pt) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len)) : 0;
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

function simplify(points: Pt[], tolerance: number): Pt[] {
  if (points.length < 3) return points;
  let max = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpDist(points[i]!, points[0]!, points[points.length - 1]!);
    if (d > max) {
      max = d;
      index = i;
    }
  }
  if (max <= tolerance) return [points[0]!, points[points.length - 1]!];
  return [
    ...simplify(points.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplify(points.slice(index), tolerance),
  ];
}

const round = ([x, y]: Pt, digits = 4): Pt => {
  const f = 10 ** digits;
  return [Math.round(x * f) / f, Math.round(y * f) / f];
};
const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];

function ringArea(ring: Pt[]) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += (ring[j]![0] - ring[i]![0]) * (ring[j]![1] + ring[i]![1]);
  }
  return sum / 2;
}

function pointInRing([x, y]: Pt, ring: Pt[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Joins line segments end to end into closed rings. */
function assembleRings(lines: Pt[][]): Pt[][] {
  const pool = lines.filter((line) => line.length >= 2).map((line) => [...line]);
  const rings: Pt[][] = [];
  while (pool.length) {
    let ring = pool.pop()!;
    let grew = true;
    while (!same(ring[0]!, ring[ring.length - 1]!) && grew) {
      grew = false;
      const end = ring[ring.length - 1]!;
      for (let i = 0; i < pool.length; i++) {
        const line = pool[i]!;
        if (same(line[0]!, end)) ring = ring.concat(line.slice(1));
        else if (same(line[line.length - 1]!, end))
          ring = ring.concat([...line].reverse().slice(1));
        else continue;
        pool.splice(i, 1);
        grew = true;
        break;
      }
    }
    if (same(ring[0]!, ring[ring.length - 1]!) && ring.length >= 4) rings.push(ring);
  }
  return rings;
}

/** Rings → GeoJSON MultiPolygon coordinates (outer CCW, holes CW, each hole in its outer). */
function toMultiPolygon(rings: Pt[][]): Pt[][][] {
  const sorted = [...rings].sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)));
  const polygons: Pt[][][] = [];
  for (const ring of sorted) {
    // Containing outers, largest first; an odd count means this ring is a hole.
    const containers = polygons.filter((polygon) => pointInRing(ring[0]!, polygon[0]!));
    if (containers.length % 2 === 1) {
      containers[containers.length - 1]!.push(ringArea(ring) > 0 ? ring : [...ring].reverse());
    } else {
      polygons.push([ringArea(ring) < 0 ? ring : [...ring].reverse()]);
    }
  }
  return polygons;
}

// ---------- OpenStreetMap boundaries ----------
const REGION_NAMES: Record<string, string> = {
  Harar: "Harari",
  "South West Ethiopia Peoples": "South West Ethiopia Peoples'",
};

function regionName(tags: Record<string, string>) {
  const raw = (tags["name:en"] ?? tags.name ?? "")
    .replace(/ Regional State$/, "")
    .replace(/ Region$/, "")
    .trim();
  return REGION_NAMES[raw] ?? raw;
}

type Admin = { name: string; osmId: number; lines: Pt[][] };

function loadLevel(file: string, tolerance: number, wayCache: Map<number, Pt[]>): Admin[] {
  const data = readJson(file) as { elements: OsmRelation[] };
  return data.elements
    .filter((element) => element.members)
    .map((relation) => ({
      name: regionName(relation.tags),
      osmId: relation.id,
      lines: relation.members
        .filter((member) => member.type === "way" && member.geometry && member.role !== "subarea")
        .map((member) => {
          const key = member.ref;
          if (!wayCache.has(key)) {
            const raw: Pt[] = member.geometry!.map(({ lon, lat }) => [lon, lat]);
            wayCache.set(
              key,
              simplify(raw, tolerance).map((p) => round(p)),
            );
          }
          return wayCache.get(key)!;
        }),
    }));
}

function buildLevel(file: string, tolerance: number) {
  const cache = new Map<number, Pt[]>();
  const admins = loadLevel(file, tolerance, cache);
  // Count how many units use each way: ways used once are on the national border.
  const usage = new Map<Pt[], number>();
  for (const admin of admins)
    for (const line of admin.lines) usage.set(line, (usage.get(line) ?? 0) + 1);
  const features = admins.map((admin) => ({
    name: admin.name,
    osmId: admin.osmId,
    polygons: toMultiPolygon(assembleRings(admin.lines)),
  }));
  const border = [...usage].filter(([, count]) => count === 1).map(([line]) => line);
  return { features, nationalRings: assembleRings(border) };
}

// Fine detail for the interactive map, coarse for the SVG overview.
const mapRegions = buildLevel("adm4.json", 0.0012);
const svgRegions = buildLevel("adm4.json", 0.006);
const hasZones = (() => {
  if (!existsSync(join(dir, "adm5.json"))) return false;
  try {
    readJson("adm5.json");
    return true;
  } catch {
    console.warn("adm5.json is incomplete; zones skipped");
    return false;
  }
})();
const mapZones = hasZones ? buildLevel("adm5.json", 0.0015) : null;

const national = toMultiPolygon(mapRegions.nationalRings);
const svgNational = svgRegions.nationalRings.sort(
  (a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)),
)[0]!;

// ---------- Natural Earth water ----------
const lakes = (
  readJson("ne_10m_lakes.geojson").features as {
    properties: Record<string, string>;
    geometry: { type: string; coordinates: unknown };
  }[]
).flatMap((feature) => {
  const parts =
    feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates as Pt[][]]
      : (feature.geometry.coordinates as Pt[][][]);
  return parts.flatMap((polygon) => {
    const outer = polygon[0]!;
    const centre: Pt = [
      outer.reduce((sum, p) => sum + p[0], 0) / outer.length,
      outer.reduce((sum, p) => sum + p[1], 0) / outer.length,
    ];
    if (!pointInRing(centre, svgNational)) return [];
    const ring = simplify(outer, 0.003).map((p) => round(p, 3));
    return ring.length >= 4 ? [{ name: feature.properties.name ?? null, ring }] : [];
  });
});

const rivers = (
  readJson("ne_10m_rivers_lake_centerlines.geojson").features as {
    properties: Record<string, unknown>;
    geometry: { type: string; coordinates: unknown };
  }[]
).flatMap((feature) => {
  if ((feature.properties.scalerank as number) > 7) return [];
  const lines =
    feature.geometry.type === "LineString"
      ? [feature.geometry.coordinates as Pt[]]
      : (feature.geometry.coordinates as Pt[][]);
  return lines.flatMap((line) => {
    const runs: Pt[][] = [];
    let run: Pt[] = [];
    for (const p of line) {
      if (pointInRing(p, svgNational)) run.push(p);
      else if (run.length) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length) runs.push(run);
    return runs
      .filter((r) => r.length >= 3)
      .map((r) => ({
        name: (feature.properties.name as string) ?? null,
        rank: feature.properties.scalerank as number,
        line: simplify(r, 0.004).map((p) => round(p, 3)),
      }));
  });
});

// ---------- write ----------
const svgGeo = {
  source: "OpenStreetMap (boundaries, ODbL) and Natural Earth 1:10m (water, public domain)",
  ring: simplify(svgNational, 0.006).map((p) => round(p, 3)),
  regions: svgRegions.features.map((feature) => ({
    name: feature.name,
    polygons: feature.polygons.map((polygon) =>
      polygon.map((ring) => ring.map((p) => round(p, 3))),
    ),
  })),
  lakes,
  rivers,
};
writeFileSync("src/config/ethiopia-geo.json", JSON.stringify(svgGeo));

const feature = (properties: Record<string, unknown>, polygons: Pt[][][]) => ({
  type: "Feature",
  properties,
  geometry: { type: "MultiPolygon", coordinates: polygons },
});
const admin = {
  type: "FeatureCollection",
  attribution: "© OpenStreetMap contributors (ODbL)",
  features: [
    feature({ level: "country", name: "Ethiopia" }, national),
    ...mapRegions.features.map((f) =>
      feature({ level: "region", name: f.name, osmId: f.osmId }, f.polygons),
    ),
    ...(mapZones?.features ?? []).map((f) =>
      feature({ level: "zone", name: f.name, osmId: f.osmId }, f.polygons),
    ),
  ],
};
mkdirSync("public/geo", { recursive: true });
writeFileSync("public/geo/ethiopia-admin.geojson", JSON.stringify(admin));

console.log({
  regions: mapRegions.features.map((f) => `${f.name} (${f.polygons.length})`),
  zones: mapZones?.features.length ?? 0,
  nationalRings: mapRegions.nationalRings.length,
  svgRingPoints: svgGeo.ring.length,
  svgBytes: JSON.stringify(svgGeo).length,
  mapBytes: JSON.stringify(admin).length,
  lakes: lakes.map((l) => l.name),
});
