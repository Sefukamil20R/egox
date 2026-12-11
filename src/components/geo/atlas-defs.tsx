import { COUNTRY_PATH, LAKE_PATHS, REGION_PATHS, RIVER_PATHS } from "./atlas-geometry";

/** Element ids of the shared atlas geometry, referenced by every `AtlasSvg`. */
export const ATLAS_IDS = {
  country: "egox-atlas-country",
  riversMajor: "egox-atlas-rivers-major",
  riversMinor: "egox-atlas-rivers-minor",
  lakes: "egox-atlas-lakes",
  region: (name: string) => `egox-atlas-region-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
} as const;

/**
 * The country, region, river and lake geometry, rendered once per page. Each
 * atlas draws it with `<use>` and its own colours, so a page with many locator
 * plates carries the geometry once instead of once per plate. Rendered by the
 * public chrome and the sign-in page, the layouts that show atlases.
 */
export function AtlasDefs() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <defs>
        <path id={ATLAS_IDS.country} d={COUNTRY_PATH} vectorEffect="non-scaling-stroke" />
        {REGION_PATHS.map((region) => (
          <path
            key={region.name}
            id={ATLAS_IDS.region(region.name)}
            d={region.d}
            fillRule="evenodd"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <g id={ATLAS_IDS.riversMajor}>
          {RIVER_PATHS.filter((river) => river.major).map((river, index) => (
            <path key={index} d={river.d} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g id={ATLAS_IDS.riversMinor}>
          {RIVER_PATHS.filter((river) => !river.major).map((river, index) => (
            <path key={index} d={river.d} vectorEffect="non-scaling-stroke" />
          ))}
        </g>
        <g id={ATLAS_IDS.lakes}>
          {LAKE_PATHS.map((d, index) => (
            <path key={index} d={d} />
          ))}
        </g>
      </defs>
    </svg>
  );
}
