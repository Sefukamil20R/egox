import { MapPin } from "lucide-react";
import { PROJECT_STATUS_COLOR } from "@/components/ui/status-badge";
import { ETHIOPIA_GEO } from "@/config/ethiopia";
import { REFERENCE_TOWNS } from "@/config/places";
import type { LatLng } from "@/domain/geo";
import type { ProjectStatus } from "@/domain/project";
import { cn } from "@/lib/utils";
import { projectPoint } from "./atlas-geometry";
import { AtlasSvg, type AtlasTone } from "./atlas-svg";

/**
 * A close-up of the atlas centred on one project: a quick sense of place
 * (rivers, lakes, borders nearby) for cards and record headers. Nearby towns
 * and lakes are named, and an optional caption names the site itself.
 */
export function ProjectLocator({
  location,
  status,
  tone = "dark",
  zoom = 3.2,
  caption,
  labelSize = 1,
  className,
}: {
  location: LatLng;
  /** The site's own name, shown along the bottom edge. */
  caption?: string;
  /** Label size relative to the default; lower it for large figures. */
  labelSize?: number;
  status: ProjectStatus;
  tone?: AtlasTone;
  /** How far to zoom in relative to the whole country. */
  zoom?: number;
  className?: string;
}) {
  const { x, y } = projectPoint(location);
  const width = 1000 / zoom;
  const height = width * 0.62;
  const color = PROJECT_STATUS_COLOR[status][tone];
  const hollow = status === "planned";
  const scale = width / 300;
  const text = scale * labelSize;
  const left = x - width / 2;
  const top = y - height / 2;
  const inView = (point: { x: number; y: number }, margin: number) =>
    point.x > left + margin &&
    point.x < left + width - margin * 3 &&
    point.y > top + margin &&
    point.y < top + height - margin;
  // Keep labels clear of the marker and of the caption strip.
  const clearOfMarker = (point: { x: number; y: number }) =>
    Math.hypot(point.x - x, point.y - y) > 16 * scale;
  const labelBottom = caption ? top + height * 0.78 : top + height;
  // Cards carry a status badge in the top-left corner.
  const clearOfBadge = (point: { x: number; y: number }) =>
    !caption || point.y > top + height * 0.26 || point.x > left + width * 0.5;

  // A town under the marker is named just below it instead of beside its own dot.
  const hostTown = REFERENCE_TOWNS.map((town) => ({ name: town.name, ...projectPoint(town) }))
    .map((town) => ({ ...town, distance: Math.hypot(town.x - x, town.y - y) }))
    .filter((town) => town.distance <= 16 * scale)
    .sort((a, b) => a.distance - b.distance)[0];
  const towns = REFERENCE_TOWNS.map((town) => ({ name: town.name, ...projectPoint(town) })).filter(
    (town) =>
      inView(town, 8 * scale) &&
      clearOfMarker(town) &&
      clearOfBadge(town) &&
      town.y < labelBottom &&
      // Keep clear of the host town's label under the marker.
      !(
        hostTown &&
        Math.abs(town.y - (y + 17 * text)) < 10 * text &&
        town.x > x - 70 * text &&
        town.x < x + 45 * text
      ),
  );
  const lakes = ETHIOPIA_GEO.lakes
    .map((lake) => {
      const points = lake.ring.map(([longitude, latitude]) =>
        projectPoint({ latitude, longitude }),
      );
      return {
        name: lake.name,
        x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
        y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
      };
    })
    .filter(
      (lake) =>
        inView(lake, 4 * scale) &&
        clearOfMarker(lake) &&
        clearOfBadge(lake) &&
        lake.y < labelBottom,
    );
  const label = tone === "dark" ? "#d6ebe2" : "#23423a";
  const halo = tone === "dark" ? "#06231d" : "#f2f6f4";

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        tone === "dark" ? "bg-canopy-950" : "bg-cloud",
        className,
      )}
    >
      <AtlasSvg
        tone={tone}
        dotSpacing={6}
        viewBox={`${left} ${top} ${width} ${height}`}
        className="h-full w-full"
      >
        <g
          style={{ fontFamily: "var(--font-sans)" }}
          fontSize={10.5 * text}
          paintOrder="stroke"
          stroke={halo}
          strokeWidth={3 * text}
          strokeLinejoin="round"
        >
          {lakes.map((lake) => (
            <text
              key={lake.name}
              x={lake.x}
              y={lake.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={label}
              fontStyle="italic"
              opacity={0.75}
            >
              {lake.name}
            </text>
          ))}
          {hostTown && (
            <text
              x={x}
              y={y + 17 * text}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={label}
              fontWeight={600}
            >
              {hostTown.name}
            </text>
          )}
          {towns.map((town) => (
            <g key={town.name}>
              <circle
                cx={town.x}
                cy={town.y}
                r={2.2 * text}
                fill={label}
                stroke="none"
                opacity={0.9}
              />
              <text
                x={town.x + 5 * text}
                y={town.y}
                dominantBaseline="middle"
                fill={label}
                fontWeight={500}
              >
                {town.name}
              </text>
            </g>
          ))}
        </g>
        <circle cx={x} cy={y} r={14 * scale} fill={color} opacity={0.16} />
        <circle
          cx={x}
          cy={y}
          r={5 * scale}
          fill={hollow ? "none" : color}
          stroke={color}
          strokeWidth={2 * scale}
        />
      </AtlasSvg>
      {caption && (
        <p
          className={cn(
            "absolute inset-x-0 bottom-0 flex items-center gap-1.5 px-3.5 pt-6 pb-3 text-[0.8125rem] font-medium",
            tone === "dark"
              ? "bg-gradient-to-t from-canopy-950 via-canopy-950/80 to-transparent text-white"
              : "bg-gradient-to-t from-cloud via-cloud/80 to-transparent text-ink",
          )}
        >
          <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-lime" />
          <span className="truncate">{caption}</span>
        </p>
      )}
    </div>
  );
}
