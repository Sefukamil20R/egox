import { ETHIOPIA_BOUNDS, ETHIOPIA_OUTLINE } from "@/config/ethiopia";
import { createProjection } from "@/domain/geo";
import { PROJECT_STATUS_INFO, PROJECT_STATUSES, type ProjectStatus } from "@/domain/project";
import { cx } from "@/lib/cx";

export type OutlinePoint = {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  status: ProjectStatus;
};

const WIDTH = 600;
const PADDING = 16;

/** Status fills match the badge tones (hex from the token palette). */
/**
 * Point styling encodes status by shape as well as colour: planned projects are
 * hollow rings (nothing is on the ground yet); the others are solid. Colours
 * follow the status badge tones, using brighter steps that stay distinct at 6px.
 */
const POINT_STYLE: Record<ProjectStatus, { color: string; hollow: boolean }> = {
  planned: { color: "var(--color-slate-700)", hollow: true },
  in_progress: { color: "var(--color-moss-500)", hollow: false },
  completed: { color: "var(--color-lake-700)", hollow: false },
  paused: { color: "var(--color-ochre-400)", hollow: false },
};

const projection = createProjection(ETHIOPIA_BOUNDS, WIDTH, PADDING);
const projectedRing = ETHIOPIA_OUTLINE.ring.map(([longitude, latitude]) =>
  projection.project({ latitude, longitude }),
);

function toPath(points: { x: number; y: number }[]) {
  return `${points.map(({ x, y }, i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")}Z`;
}

const outlinePath = toPath(projectedRing);

// Inset copies of the outline, scaled towards its centroid: the "contour" motif
// shared with the logo. Purely decorative and hidden from assistive technology.
const centroid = projectedRing.reduce(
  (acc, p) => ({ x: acc.x + p.x / projectedRing.length, y: acc.y + p.y / projectedRing.length }),
  { x: 0, y: 0 },
);
const contourPaths = [0.72, 0.44].map((scale) =>
  toPath(
    projectedRing.map((p) => ({
      x: centroid.x + (p.x - centroid.x) * scale,
      y: centroid.y + (p.y - centroid.y) * scale,
    })),
  ),
);

/** Legend using exactly the point symbols drawn on the outline. */
export function OutlineLegend({ className }: { className?: string }) {
  return (
    <ul
      aria-label="Project status legend"
      className={cx("flex flex-wrap gap-x-5 gap-y-2", className)}
    >
      {PROJECT_STATUSES.map((status) => {
        const { color, hollow } = POINT_STYLE[status];
        return (
          <li key={status} className="flex items-center gap-2 text-[0.8125rem] text-ink-soft">
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              {hollow ? (
                <circle
                  cx="8"
                  cy="8"
                  r="4.5"
                  fill="var(--color-paper-raised)"
                  stroke={color}
                  strokeWidth="2.5"
                />
              ) : (
                <circle cx="8" cy="8" r="5.5" fill={color} />
              )}
            </svg>
            {PROJECT_STATUS_INFO[status].label}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Ethiopia outline (Natural Earth, public domain) with optional project points.
 * Rendered on the server as plain SVG: no map library, no client JavaScript.
 */
export function EthiopiaOutline({
  points = [],
  className,
  title = "Outline of Ethiopia",
}: {
  points?: OutlinePoint[];
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${projection.height.toFixed(0)}`}
      role="img"
      aria-label={
        points.length > 0
          ? `${title}, with ${points.length} approximate sample project locations`
          : title
      }
      className={cx("h-auto w-full", className)}
    >
      <g aria-hidden="true">
        <path
          d={outlinePath}
          fill="var(--color-paper-raised)"
          stroke="var(--color-ink)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {contourPaths.map((d) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke="var(--color-rule)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        ))}
      </g>
      {points.map((point) => {
        const { x, y } = projection.project(point);
        const { color, hollow } = POINT_STYLE[point.status];
        return (
          <g key={point.id}>
            <title>{point.label}</title>
            <circle cx={x} cy={y} r="12" fill={color} opacity="0.14" />
            {hollow ? (
              <circle
                cx={x}
                cy={y}
                r="5"
                fill="var(--color-paper-raised)"
                stroke={color}
                strokeWidth="2.5"
              />
            ) : (
              <circle
                cx={x}
                cy={y}
                r="6"
                fill={color}
                stroke="var(--color-paper-raised)"
                strokeWidth="2"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
