import { PROJECT_STATUS_COLOR } from "@/components/ui/status-badge";
import type { LatLng } from "@/domain/geo";
import type { ProjectStatus } from "@/domain/project";
import { cn } from "@/lib/utils";
import { projectPoint } from "./atlas-geometry";
import { AtlasSvg, type AtlasTone } from "./atlas-svg";

/**
 * A close-up of the atlas centred on one project: a quick sense of place
 * (rivers, lakes, borders nearby) for cards and record headers.
 */
export function ProjectLocator({
  location,
  status,
  tone = "dark",
  zoom = 3.2,
  className,
}: {
  location: LatLng;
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
        viewBox={`${x - width / 2} ${y - height / 2} ${width} ${height}`}
        className="h-full w-full"
      >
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
    </div>
  );
}
