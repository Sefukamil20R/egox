import { useId } from "react";
import { cn } from "@/lib/utils";
import { ATLAS_IDS } from "./atlas-defs";
import { ATLAS_HEIGHT, ATLAS_WIDTH, REGION_PATHS } from "./atlas-geometry";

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
 * The geometry itself comes from `AtlasDefs`, which the page renders once.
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
          <use href={`#${ATLAS_IDS.country}`} />
        </clipPath>
      </defs>
      <use href={`#${ATLAS_IDS.country}`} fill={c.land} />
      <g clipPath={`url(#land-${id})`}>
        <rect width={ATLAS_WIDTH} height={ATLAS_HEIGHT} fill={`url(#dots-${id})`} />
        <rect width={ATLAS_WIDTH} height={ATLAS_HEIGHT} fill={`url(#glow-${id})`} />
        <g fill="none" stroke={c.river} strokeLinecap="round" strokeLinejoin="round">
          <use href={`#${ATLAS_IDS.riversMajor}`} strokeWidth={1.6} opacity={0.9} />
          <use href={`#${ATLAS_IDS.riversMinor}`} strokeWidth={1} opacity={0.6} />
        </g>
        {REGION_PATHS.map((region) => (
          <use
            key={region.name}
            href={`#${ATLAS_IDS.region(region.name)}`}
            fill={region.name === highlightRegion ? c.regionHighlight : "transparent"}
            stroke={c.region}
            strokeWidth={0.9}
            strokeLinejoin="round"
            className="transition-[fill] duration-500"
          />
        ))}
        <use href={`#${ATLAS_IDS.lakes}`} fill={c.lake} />
      </g>
      <use
        href={`#${ATLAS_IDS.country}`}
        fill="none"
        stroke={c.landEdge}
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
      {children}
    </svg>
  );
}
