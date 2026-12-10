"use client";

import { ArrowRight, X } from "lucide-react";
import type { GeoJSONSource, Map as MapLibreMap, StyleSpecification } from "maplibre-gl";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { projectHref } from "@/components/projects/links";
import { PROJECT_STATUS_COLOR, ProjectStatusBadge } from "@/components/ui/status-badge";
import { ETHIOPIA_ADMIN_GEOJSON_PATH } from "@/config/ethiopia";
import { PROJECT_CATEGORY_INFO, PROJECT_STATUS_INFO } from "@/domain/project";
import { treeCountLabel } from "@/domain/project-copy";
import { cn } from "@/lib/utils";
import { atlasPercent } from "./atlas-geometry";
import { AtlasSvg } from "./atlas-svg";
import type { AtlasProject } from "./hero-atlas";

/**
 * Base map: a MapLibre style from MAP_STYLE_URL (by default OpenFreeMap, with
 * OpenStreetMap data and no API key); attribution is shown by MapLibre. Everything
 * E-GOX-specific (national outline, regions, zones, projects) is local data.
 */
const BASE_STYLE_TIMEOUT_MS = 8_000;

/** Used when the base map is unavailable: our own layers on a plain background. */
const LOCAL_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#eef3f1" } }],
};

/** Height a pinned card needs above its marker before it flips below. */
const CARD_CLEARANCE = 230;
/** Sticky site header plus directory toolbar: map content behind them is not visible. */
const STICKY_CHROME_HEIGHT = 140;

const MAX_BOUNDS: [[number, number], [number, number]] = [
  [22, -6],
  [59, 23],
];
const ETHIOPIA_FIT: [[number, number], [number, number]] = [
  [33, 3.4],
  [48, 14.9],
];

/** Hex values for map paint (the canvas cannot read CSS variables). */
const STATUS_HEX = {
  planned: "#4f5d6b",
  in_progress: "#2a6f2d",
  completed: "#0f6b64",
  paused: "#9a4a07",
} as const;

const BRAND = {
  land: "#f7faf9",
  water: "#cfe5e9",
  green: "#e4efe8",
  country: "#145244",
  region: "#7a9a8f",
  zone: "#b7c8c2",
  highlight: "#b7f36b",
  mask: "#ffffff",
};

type Props = {
  projects: AtlasProject[];
  selectedSlug: string | null;
  hoveredSlug: string | null;
  onSelect: (slug: string | null) => void;
  onHover?: (slug: string | null) => void;
  /** Region to highlight when nothing is selected, e.g. the region filter. */
  focusRegion?: string | null;
  /** MapLibre style for the base layer (MAP_STYLE_URL, validated on the server). */
  styleUrl: string;
  /** Pixels covered on the left by a floating panel (wide screens only). */
  insetLeft?: number;
  /** Frame the whole country rather than the projects (nothing is filtered). */
  frameCountry?: boolean;
  className?: string;
};

function toFeatures(projects: AtlasProject[]) {
  return {
    type: "FeatureCollection" as const,
    features: projects.map((project) => ({
      type: "Feature" as const,
      properties: { slug: project.slug, status: project.status, name: project.name },
      geometry: { type: "Point" as const, coordinates: [project.longitude, project.latitude] },
    })),
  };
}

type AdminCollection = GeoJSON.FeatureCollection<
  GeoJSON.MultiPolygon,
  { level: string; name: string }
>;

let adminRequest: Promise<AdminCollection> | null = null;
function loadAdmin() {
  adminRequest ??= fetch(ETHIOPIA_ADMIN_GEOJSON_PATH).then((response) => {
    if (!response.ok) throw new Error(`Boundaries unavailable (${response.status})`);
    return response.json() as Promise<AdminCollection>;
  });
  return adminRequest;
}

const STATUS_COLOR_EXPRESSION = [
  "match",
  ["get", "status"],
  "planned",
  STATUS_HEX.planned,
  "in_progress",
  STATUS_HEX.in_progress,
  "completed",
  STATUS_HEX.completed,
  STATUS_HEX.paused,
] as unknown as string;

/** Adds E-GOX's own layers. Runs after every style load (base or local). */
function addOverlay(map: MapLibreMap, admin: AdminCollection, projects: AtlasProject[]) {
  const country = admin.features.filter((f) => f.properties.level === "country");
  const regions = admin.features.filter((f) => f.properties.level === "region");
  const zones = admin.features.filter((f) => f.properties.level === "zone");

  const mask: GeoJSON.Feature<GeoJSON.Polygon> = {
    type: "Feature",
    properties: {},
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [-180, -85],
          [180, -85],
          [180, 85],
          [-180, 85],
          [-180, -85],
        ],
        ...country.flatMap((f) => f.geometry.coordinates.map((polygon) => polygon[0]!)),
      ],
    },
  };

  map.addSource("egox-mask", { type: "geojson", data: mask });
  map.addSource("egox-country", {
    type: "geojson",
    data: { type: "FeatureCollection", features: country },
  });
  map.addSource("egox-regions", {
    type: "geojson",
    data: { type: "FeatureCollection", features: regions },
    promoteId: "name",
  });
  map.addSource("egox-zones", {
    type: "geojson",
    data: { type: "FeatureCollection", features: zones },
  });
  map.addSource("egox-projects", {
    type: "geojson",
    data: toFeatures(projects),
    promoteId: "slug",
  });

  const firstSymbol = map.getStyle().layers.find((layer) => layer.type === "symbol")?.id;
  map.addLayer(
    {
      id: "egox-region-fill",
      type: "fill",
      source: "egox-regions",
      paint: {
        "fill-color": BRAND.highlight,
        "fill-opacity": ["case", ["boolean", ["feature-state", "highlight"], false], 0.16, 0],
        "fill-opacity-transition": { duration: 500 },
      },
    },
    firstSymbol,
  );
  map.addLayer({
    id: "egox-mask",
    type: "fill",
    source: "egox-mask",
    paint: { "fill-color": BRAND.mask, "fill-opacity": 0.78 },
  });
  map.addLayer({
    id: "egox-zone-line",
    type: "line",
    source: "egox-zones",
    minzoom: 6.5,
    paint: { "line-color": BRAND.zone, "line-width": 0.8, "line-dasharray": [2, 2] },
  });
  map.addLayer({
    id: "egox-region-line",
    type: "line",
    source: "egox-regions",
    paint: {
      "line-color": [
        "case",
        ["boolean", ["feature-state", "highlight"], false],
        BRAND.country,
        BRAND.region,
      ],
      "line-width": [
        "interpolate",
        ["linear"],
        ["zoom"],
        4,
        ["case", ["boolean", ["feature-state", "highlight"], false], 1.6, 0.7],
        9,
        ["case", ["boolean", ["feature-state", "highlight"], false], 2.6, 1.4],
      ],
    },
  });
  map.addLayer({
    id: "egox-country-line",
    type: "line",
    source: "egox-country",
    paint: {
      "line-color": BRAND.country,
      "line-width": ["interpolate", ["linear"], ["zoom"], 4, 1.6, 9, 3],
    },
  });
  map.addLayer({
    id: "egox-project-halo",
    type: "circle",
    source: "egox-projects",
    paint: {
      "circle-color": STATUS_COLOR_EXPRESSION,
      "circle-opacity": [
        "case",
        [
          "any",
          ["boolean", ["feature-state", "selected"], false],
          ["boolean", ["feature-state", "hover"], false],
        ],
        0.28,
        0.14,
      ],
      "circle-radius": [
        "case",
        ["boolean", ["feature-state", "selected"], false],
        24,
        ["boolean", ["feature-state", "hover"], false],
        20,
        15,
      ],
      "circle-radius-transition": { duration: 300 },
      "circle-opacity-transition": { duration: 300 },
    },
  });
  map.addLayer({
    id: "egox-project-point",
    type: "circle",
    source: "egox-projects",
    paint: {
      "circle-color": [
        "case",
        ["==", ["get", "status"], "planned"],
        "#ffffff",
        STATUS_COLOR_EXPRESSION,
      ],
      "circle-stroke-color": [
        "case",
        ["==", ["get", "status"], "planned"],
        STATUS_COLOR_EXPRESSION,
        "#ffffff",
      ],
      "circle-stroke-width": ["case", ["==", ["get", "status"], "planned"], 3, 2.5],
      "circle-radius": ["case", ["boolean", ["feature-state", "selected"], false], 9.5, 7.5],
      "circle-radius-transition": { duration: 250 },
    },
  });
}

/** A floating panel only covers the map when the map is wide enough to show it. */
function effectiveInset(map: MapLibreMap, insetLeft: number) {
  return map.getContainer().clientWidth >= 900 ? insetLeft : 0;
}

function framePadding(map: MapLibreMap, insetLeft: number) {
  return { top: 64, right: 64, bottom: 64, left: 64 + effectiveInset(map, insetLeft) };
}

/** Tone the base style toward the brand: cool land, soft water, quiet greens. */
function brandBaseStyle(map: MapLibreMap) {
  for (const layer of map.getStyle().layers) {
    const id = layer.id;
    if (id.startsWith("egox-")) continue;
    try {
      if (layer.type === "background") map.setPaintProperty(id, "background-color", BRAND.land);
      else if (layer.type === "fill" && /water/.test(id))
        map.setPaintProperty(id, "fill-color", BRAND.water);
      else if (layer.type === "line" && /waterway|river/.test(id))
        map.setPaintProperty(id, "line-color", BRAND.water);
      else if (layer.type === "fill" && /park|wood|forest|grass|landcover/.test(id))
        map.setPaintProperty(id, "fill-color", BRAND.green);
      // Our own boundaries replace the base map's administrative lines.
      else if (layer.type === "line" && /boundary|admin/.test(id))
        map.setLayoutProperty(id, "visibility", "none");
    } catch {
      // A layer that rejects a property keeps its default look.
    }
  }
}

/**
 * Interactive project map (MapLibre GL). Ethiopia's national, regional and zone
 * boundaries come from local OpenStreetMap-derived data; markers sit at each
 * project's stored coordinates and stay in step with the list beside the map.
 */
export function ProjectMap({
  projects,
  selectedSlug,
  hoveredSlug,
  onSelect,
  onHover,
  focusRegion = null,
  styleUrl,
  insetLeft = 0,
  frameCountry = false,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [cardPoint, setCardPoint] = useState<{
    x: number;
    y: number;
    below: boolean;
  } | null>(null);
  const reduceMotion = useReducedMotion();

  // Latest values for map event handlers registered once.
  const latest = useRef({ projects, onSelect, onHover });
  useEffect(() => {
    latest.current = { projects, onSelect, onHover };
  });

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let map: MapLibreMap | null = null;
    let usingLocalStyle = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      const [maplibre, admin] = await Promise.all([import("maplibre-gl"), loadAdmin()]);
      if (cancelled || !containerRef.current) return;

      map = new maplibre.Map({
        container: containerRef.current,
        style: styleUrl,
        bounds: ETHIOPIA_FIT,
        fitBoundsOptions: { padding: 32 },
        maxBounds: MAX_BOUNDS,
        minZoom: 3,
        maxZoom: 16,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      mapRef.current = map;

      const switchToLocalStyle = () => {
        if (usingLocalStyle || !map) return;
        usingLocalStyle = true;
        map.setStyle(LOCAL_STYLE);
      };
      // If the base map has not arrived in time, carry on with local data only.
      fallbackTimer = setTimeout(() => {
        if (!map?.isStyleLoaded()) switchToLocalStyle();
      }, BASE_STYLE_TIMEOUT_MS);
      map.on("error", () => {
        if (!map?.isStyleLoaded()) switchToLocalStyle();
      });

      map.on("style.load", () => {
        if (!map || map.getSource("egox-projects")) return;
        clearTimeout(fallbackTimer);
        if (!usingLocalStyle) brandBaseStyle(map);
        addOverlay(map, admin, latest.current.projects);
        setReady(true);
      });

      map.on("mousemove", "egox-project-point", (event) => {
        const slug = event.features?.[0]?.properties?.slug as string | undefined;
        map!.getCanvas().style.cursor = "pointer";
        if (slug) latest.current.onHover?.(slug);
      });
      map.on("mouseleave", "egox-project-point", () => {
        map!.getCanvas().style.cursor = "";
        latest.current.onHover?.(null);
      });
      map.on("click", (event) => {
        if (!map?.getLayer("egox-project-point")) return;
        const [feature] = map.queryRenderedFeatures(event.point, {
          layers: ["egox-project-point", "egox-project-halo"],
        });
        latest.current.onSelect((feature?.properties?.slug as string | undefined) ?? null);
      });
    })().catch((error: unknown) => {
      console.warn("Map could not start", error);
      setFailed(true);
    });

    return () => {
      cancelled = true;
      clearTimeout(fallbackTimer);
      map?.remove();
      mapRef.current = null;
    };
  }, [styleUrl]);

  // Results changed: update the points and frame them.
  const resultsKey = projects.map((project) => project.slug).join(",");
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("egox-projects") as GeoJSONSource | undefined)?.setData(toFeatures(projects));
    if (projects.length === 0) return;
    if (frameCountry) {
      map.fitBounds(ETHIOPIA_FIT, {
        padding: framePadding(map, insetLeft),
        duration: reduceMotion ? 0 : 900,
      });
      return;
    }
    const lngs = projects.map((project) => project.longitude);
    const lats = projects.map((project) => project.latitude);
    const pad = projects.length === 1 ? 1.2 : 0.4;
    map.fitBounds(
      [
        [Math.min(...lngs) - pad, Math.min(...lats) - pad],
        [Math.max(...lngs) + pad, Math.max(...lats) + pad],
      ],
      { padding: framePadding(map, insetLeft), maxZoom: 7.5, duration: reduceMotion ? 0 : 900 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, resultsKey, frameCountry]);

  const selected = projects.find((project) => project.slug === selectedSlug) ?? null;
  const highlightRegion = selected?.region ?? focusRegion;

  // Selection, hover and region highlight as feature state.
  const previous = useRef<{
    selected: string | null;
    hovered: string | null;
    region: string | null;
  }>({ selected: null, hovered: null, region: null });
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const prev = previous.current;
    const setProject = (slug: string | null, key: "selected" | "hover", value: boolean) => {
      if (slug) map.setFeatureState({ source: "egox-projects", id: slug }, { [key]: value });
    };
    const setRegion = (name: string | null, value: boolean) => {
      if (name) map.setFeatureState({ source: "egox-regions", id: name }, { highlight: value });
    };
    setProject(prev.selected, "selected", false);
    setProject(prev.hovered, "hover", false);
    setRegion(prev.region, false);
    setProject(selectedSlug, "selected", true);
    setProject(hoveredSlug, "hover", true);
    setRegion(highlightRegion, true);

    if (selected && selectedSlug !== prev.selected) {
      map.easeTo({
        center: [selected.longitude, selected.latitude],
        zoom: Math.max(map.getZoom(), 6.4),
        duration: reduceMotion ? 0 : 900,
        offset: [effectiveInset(map, insetLeft) / 2, 70],
      });
    }
    previous.current = { selected: selectedSlug, hovered: hoveredSlug, region: highlightRegion };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, selectedSlug, hoveredSlug, highlightRegion, resultsKey]);

  // Keep the selected card pinned to its marker while the map moves.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !selected) {
      setCardPoint(null);
      return;
    }
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const point = map.project([selected.longitude, selected.latitude]);
        // Room above the marker as seen on screen: part of the map may sit
        // under the sticky toolbar or above the viewport.
        const top = map.getContainer().getBoundingClientRect().top;
        const visibleTop = Math.max(top, STICKY_CHROME_HEIGHT);
        const below = top + point.y - visibleTop < CARD_CLEARANCE;
        setCardPoint({ x: point.x, y: point.y, below });
      });
    };
    update();
    map.on("move", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      map.off("move", update);
      window.removeEventListener("scroll", update);
    };
  }, [ready, selected]);

  if (failed) {
    return (
      <StaticProjectMap
        projects={projects}
        selectedSlug={selectedSlug}
        onSelect={onSelect}
        className={className}
      />
    );
  }

  return (
    <div
      role="region"
      aria-label="Map of projects"
      className={cn("relative isolate overflow-hidden bg-cloud", className)}
    >
      {/* Inline: maplibre-gl.css sets .maplibregl-map { position: relative }. */}
      <div ref={containerRef} style={{ position: "absolute", inset: 0 }} />
      <AnimatePresence>
        {!ready && (
          <motion.div
            key="loading"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 grid place-items-center bg-cloud"
          >
            <div className="w-2/3 max-w-md animate-pulse opacity-60">
              <AtlasSvg tone="light" />
            </div>
            <p className="sr-only" role="status">
              Loading map
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selected && cardPoint && (
          <div
            key={`pin-${selected.slug}`}
            className="pointer-events-none absolute z-10 hidden w-72 sm:block"
            style={{
              left: cardPoint.x,
              top: cardPoint.y,
              transform: cardPoint.below
                ? "translate(-50%, 28px)"
                : "translate(-50%, calc(-100% - 28px))",
            }}
          >
            <MapCard project={selected} onClose={() => onSelect(null)} />
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {selected && (
          <div
            key={`sheet-${selected.slug}`}
            className="absolute inset-x-3 bottom-3 z-10 sm:hidden"
          >
            <MapCard project={selected} onClose={() => onSelect(null)} />
          </div>
        )}
      </AnimatePresence>
      <StatusKey />
    </div>
  );
}

function MapCard({ project, onClose }: { project: AtlasProject; onClose: () => void }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="pointer-events-auto rounded-2xl border border-line bg-white p-4 shadow-float"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="kicker text-ink-muted">
          {PROJECT_CATEGORY_INFO[project.category].label} · {project.region}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close project card"
          className="-mt-1 -mr-1 rounded-full p-1 text-ink-muted transition-colors hover:bg-cloud hover:text-ink"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <h3 className="mt-1.5 font-display text-lg leading-tight font-semibold tracking-tight text-ink">
        {project.name}
      </h3>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <ProjectStatusBadge status={project.status} size="sm" />
        <span className="text-xs text-ink-muted">{treeCountLabel(project, project.treeCount)}</span>
      </div>
      <Link
        href={projectHref(project.slug)}
        className="group mt-3.5 flex items-center justify-between border-t border-line pt-3 text-sm font-semibold text-canopy-600 hover:text-canopy-900"
      >
        Open project
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform duration-200 group-hover:translate-x-1"
        />
      </Link>
    </motion.article>
  );
}

function StatusKey() {
  return (
    <ul
      aria-label="Status key"
      className="absolute bottom-3 left-3 z-[5] hidden gap-3 rounded-full bg-white/90 px-3.5 py-2 text-xs text-ink-soft shadow-soft backdrop-blur sm:flex"
    >
      {(Object.keys(STATUS_HEX) as (keyof typeof STATUS_HEX)[]).map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-full"
            style={
              status === "planned"
                ? { boxShadow: `inset 0 0 0 2px ${STATUS_HEX[status]}` }
                : { backgroundColor: STATUS_HEX[status] }
            }
          />
          {PROJECT_STATUS_INFO[status].label}
        </li>
      ))}
    </ul>
  );
}

/** Last resort when the browser cannot run the map (no WebGL): the static atlas. */
function StaticProjectMap({
  projects,
  selectedSlug,
  onSelect,
  className,
}: Pick<Props, "projects" | "selectedSlug" | "onSelect" | "className">) {
  const selected = projects.find((project) => project.slug === selectedSlug) ?? null;
  return (
    <div
      role="region"
      aria-label="Map of projects"
      className={cn("relative flex flex-col overflow-hidden bg-cloud", className)}
    >
      <div className="relative m-auto w-[86%] max-w-xl">
        <AtlasSvg tone="light" highlightRegion={selected?.region} />
        <ul className="absolute inset-0">
          {projects.map((project) => {
            const { left, top } = atlasPercent(project);
            const color = PROJECT_STATUS_COLOR[project.status].light;
            return (
              <li
                key={project.slug}
                className="absolute"
                style={{ left: `${left}%`, top: `${top}%` }}
              >
                <button
                  type="button"
                  aria-pressed={project.slug === selectedSlug}
                  aria-label={project.name}
                  onClick={() => onSelect(project.slug)}
                  className="absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 m-auto size-3 rounded-full ring-2 ring-white"
                    style={{ backgroundColor: color }}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <AnimatePresence>
        {selected && (
          <div
            key={selected.slug}
            className="absolute inset-x-3 bottom-3 z-10 sm:right-auto sm:w-72"
          >
            <MapCard project={selected} onClose={() => onSelect(null)} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
