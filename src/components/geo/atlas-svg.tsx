import { useId } from "react";
import { cn } from "@/lib/utils";
import {
  ATLAS_HEIGHT,
  ATLAS_WIDTH,
  COUNTRY_PATH,
  LAKE_PATHS,
  REGION_PATHS,
  RIVER_PATHS,
} from "./atlas-geometry";

export type AtlasTone = "dark" | "light";

const TONES = {
  dark: {
    land: "#0a3329",
    landEdge: "#2c6b5b",
    dots: "#1f5d4d",
    region: "#1c4d40",
    regionHighlight: "rgba(183,243,107,0.08)",
    river: "#2f7f8f",
    lake: "#1b6f7d",
    glow: "rgba(183,243,107,0.10)",
  },
  light: {
    land: "#ffffff",
    landEdge: "#b9c8c3",
    dots: "#dbe5e1",
    region: "#dfe7e4",
    regionHighlight: "rgba(29,106,87,0.07)",
    river: "#9cc9d1",
    lake: "#cfe7ec",
    glow: "rgba(29,106,87,0.06)",
  },
} as const;

/**
 * The country from OpenStreetMap boundaries: land with a fine dot texture,
 * regional borders, and Natural Earth rivers and lakes. Decorative; meaning is carried by the
 * markers and lists that accompany it. `viewBox` can crop to a region.
 */
export function AtlasSvg({
  tone = "dark",
  viewBox = `0 0 ${ATLAS_WIDTH} ${ATLAS_HEIGHT}`,
  className,
  children,
  dotSpacing = 9,
  highlightRegion,
}: {
  tone?: AtlasTone;
  viewBox?: string;
  className?: string;
  children?: React.ReactNode;
  dotSpacing?: number;
  /** Region to tint, e.g. the selected project's region. */
  highlightRegion?: string;
}) {
  const id = useId().replace(/:/g, "");
  const c = TONES[tone];
  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={cn("block h-auto w-full overflow-visible", className)}
    >
      <defs>
        <pattern
          id={`dots-${id}`}
          width={dotSpacing}
          height={dotSpacing}
          patternUnits="userSpaceOnUse"
        >
          <circle cx={dotSpacing / 2} cy={dotSpacing / 2} r={dotSpacing * 0.11} fill={c.dots} />
        </pattern>
        <radialGradient id={`glow-${id}`} cx="45%" cy="45%" r="60%">
          <stop offset="0%" stopColor={c.glow} />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
        <clipPath id={`land-${id}`}>
          <path d={COUNTRY_PATH} />
        </clipPath>
      </defs>
      <path d={COUNTRY_PATH} fill={c.land} />
      <g clipPath={`url(#land-${id})`}>
        <rect width={ATLAS_WIDTH} height={ATLAS_HEIGHT} fill={`url(#dots-${id})`} />
        <rect width={ATLAS_WIDTH} height={ATLAS_HEIGHT} fill={`url(#glow-${id})`} />
        {RIVER_PATHS.map((river, index) => (
          <path
            key={index}
            d={river.d}
            fill="none"
            stroke={c.river}
            strokeWidth={river.major ? 1.6 : 1}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={river.major ? 0.9 : 0.6}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {REGION_PATHS.map((region) => (
          <path
            key={region.name}
            d={region.d}
            fill={region.name === highlightRegion ? c.regionHighlight : "transparent"}
            fillRule="evenodd"
            stroke={c.region}
            strokeWidth={0.9}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            className="transition-[fill] duration-500"
          />
        ))}
        {LAKE_PATHS.map((d, index) => (
          <path key={index} d={d} fill={c.lake} />
        ))}
      </g>
      <path
        d={COUNTRY_PATH}
        fill="none"
        stroke={c.landEdge}
        strokeWidth={1.25}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {children}
    </svg>
  );
}
