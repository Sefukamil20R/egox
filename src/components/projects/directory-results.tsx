"use client";

import { ArrowUpRight, List, LocateFixed, Map as MapIcon, MapPin } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import type { AtlasProject } from "@/components/geo/hero-atlas";
import { ProjectMap } from "@/components/geo/project-map";
import { ProjectLocator } from "@/components/geo/project-locator";
import { ProjectCard } from "@/components/projects/project-card";
import { CategoryLabel } from "@/components/ui/category-label";
import { ProjectStatusBadge } from "@/components/ui/status-badge";
import { type DirectoryView, directoryHref } from "@/domain/directory-view";
import { projectStartLabel, treeCountLabel } from "@/domain/project-copy";
import type { ProjectSummary } from "@/domain/records";
import { useDockVisible } from "@/lib/use-dock-visible";
import { cn } from "@/lib/utils";
import { projectHref } from "./links";

/**
 * Results in the chosen layout. In the split and map views the list and the
 * map share one selection: hovering a row lights its marker, choosing a marker
 * scrolls its row into view.
 */
export function DirectoryResults({
  projects,
  view,
  filterQuery,
  focusRegion = null,
  mapStyleUrl,
  today,
  emptyState,
}: {
  projects: ProjectSummary[];
  view: DirectoryView;
  /** The current filter query string, used to build view links. */
  filterQuery: string;
  /** The region filter, highlighted on the map. */
  focusRegion?: string | null;
  mapStyleUrl: string;
  /** Today's calendar date, so start dates read as past or upcoming. */
  today: string;
  emptyState: React.ReactNode;
}) {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const rowRefs = useRef(new Map<string, HTMLElement>());
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const enter = (index: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.35,
            delay: Math.min(index, 8) * 0.04,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  // A selection that the filters removed is dropped.
  const visibleSelected = projects.some((project) => project.slug === selectedSlug)
    ? selectedSlug
    : null;

  function selectFromMap(slug: string | null) {
    setSelectedSlug(slug);
    if (slug) {
      rowRefs.current.get(slug)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  const mapHref = directoryHref(filterQuery, "map") as Route;
  const listHref = directoryHref(filterQuery, "list") as Route;

  if (projects.length === 0) return <>{emptyState}</>;

  if (view === "list") {
    return (
      <>
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((project, index) => (
            <motion.li key={project.id} {...enter(index)} className="flex">
              <ProjectCard project={project} className="w-full" />
            </motion.li>
          ))}
        </ul>
        <FloatingSwitch href={mapHref} label="Show map" icon="map" />
      </>
    );
  }

  const map = (
    <ProjectMap
      projects={projects as AtlasProject[]}
      selectedSlug={visibleSelected}
      hoveredSlug={hoveredSlug}
      onSelect={selectFromMap}
      onHover={setHoveredSlug}
      focusRegion={focusRegion}
      styleUrl={mapStyleUrl}
      frameCountry={filterQuery === ""}
      className="h-full w-full"
    />
  );

  // Map page: the list is a column beside the map, never on top of it.
  if (view === "map") {
    return (
      <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[22rem_1fr]">
        <aside
          aria-label="Projects on the map"
          className="hidden min-h-0 flex-col border-r border-line bg-white lg:flex"
        >
          <div className="border-b border-line px-5 py-3.5">
            <p className="text-sm text-ink-muted">
              <strong className="font-semibold text-ink">{projects.length}</strong>{" "}
              {projects.length === 1 ? "project" : "projects"}
            </p>
            <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
              Choose a name to find it on the map.
            </p>
          </div>
          <ul className="flex-1 space-y-1 overflow-y-auto p-2">
            {projects.map((project) => (
              <li
                key={project.id}
                ref={(node) => {
                  if (node) rowRefs.current.set(project.slug, node);
                  else rowRefs.current.delete(project.slug);
                }}
              >
                <CompactRow
                  project={project}
                  active={project.slug === visibleSelected || project.slug === hoveredSlug}
                  onLocate={() => setSelectedSlug(project.slug)}
                  onHover={setHoveredSlug}
                />
              </li>
            ))}
          </ul>
        </aside>
        <div className="relative min-h-0">{map}</div>
        <FloatingSwitch href={listHref} label="Show list" icon="list" stay />
      </div>
    );
  }

  // Split: list beside a sticky map (map hidden below lg; a floating button opens it).
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-8">
      <ul className="space-y-2 lg:col-span-7">
        {projects.map((project, index) => (
          <motion.li
            key={project.id}
            {...enter(index)}
            ref={(node) => {
              if (node) rowRefs.current.set(project.slug, node);
              else rowRefs.current.delete(project.slug);
            }}
            className="scroll-mt-40"
          >
            <ProjectRow
              project={project}
              active={project.slug === visibleSelected || project.slug === hoveredSlug}
              onLocate={() => setSelectedSlug(project.slug)}
              onHover={setHoveredSlug}
              today={today}
            />
          </motion.li>
        ))}
      </ul>
      <div className="hidden lg:col-span-5 lg:block">
        <div className="sticky top-[10.5rem] h-[calc(100dvh-12rem)] min-h-[30rem] overflow-hidden rounded-card border border-line">
          {map}
        </div>
      </div>
      <FloatingSwitch
        href={mapHref}
        label="Show map"
        icon="map"
        onClick={() => router.prefetch(mapHref)}
      />
    </div>
  );
}

function ProjectRow({
  project,
  active,
  onLocate,
  onHover,
  today,
}: {
  project: ProjectSummary;
  active: boolean;
  onLocate: () => void;
  onHover: (slug: string | null) => void;
  today: string;
}) {
  const start = projectStartLabel(project, today);
  return (
    <article
      onMouseEnter={() => onHover(project.slug)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "group relative grid grid-cols-[5.5rem_1fr] gap-4 rounded-card p-2.5 transition-colors duration-200 sm:grid-cols-[11rem_1fr] sm:gap-6 sm:p-4",
        active ? "bg-cloud" : "hover:bg-cloud",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-canopy-600",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-6 bottom-6 -left-2.5 w-[3px] rounded-full bg-lime transition-[scale,opacity] duration-300 ease-[var(--ease-out-soft)]",
          active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0",
        )}
      />
      <div className="self-start overflow-hidden rounded-xl sm:self-stretch sm:rounded-2xl">
        <ProjectLocator
          location={project}
          status={project.status}
          zoom={3.6}
          className="aspect-square transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.06] motion-reduce:group-hover:scale-100 sm:aspect-auto sm:h-full sm:min-h-32"
        />
      </div>
      <div className="flex min-w-0 flex-col sm:py-1">
        <div className="flex items-start justify-between gap-4">
          <p className="kicker text-ink-muted">
            <CategoryLabel category={project.category} withIcon={false} className="text-inherit" />
            <span aria-hidden="true"> · </span>
            {project.region}
          </p>
          <ArrowUpRight
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-muted transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
          />
        </div>
        <h3 className="mt-1 font-display text-[1.1875rem] leading-[1.15] font-semibold tracking-tight text-ink sm:mt-1.5 sm:text-[1.375rem]">
          <Link
            href={projectHref(project.slug)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {project.name}
          </Link>
        </h3>
        <p className="mt-1.5 flex items-start gap-1.5 text-[0.8125rem] text-ink-muted">
          <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {project.locality}
        </p>
        <p className="mt-2 hidden text-[0.9375rem] leading-relaxed text-ink-soft sm:line-clamp-2">
          {project.summary}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-3">
          <ProjectStatusBadge status={project.status} size="sm" />
          <span className="text-[0.8125rem] text-ink-muted">
            {treeCountLabel(project, project.treeCount)}
            {start && <>, {start}</>}
          </span>
          <button
            type="button"
            onClick={onLocate}
            className="relative z-10 ml-auto hidden h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-canopy-600 transition-colors hover:bg-white lg:inline-flex"
          >
            <LocateFixed aria-hidden="true" className="size-3.5" />
            Show on map
            <span className="sr-only">: {project.name}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

function CompactRow({
  project,
  active,
  onLocate,
  onHover,
}: {
  project: ProjectSummary;
  active: boolean;
  onLocate: () => void;
  onHover: (slug: string | null) => void;
}) {
  return (
    <div
      onMouseEnter={() => onHover(project.slug)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "group/row relative rounded-xl p-3 transition-colors duration-200",
        active ? "bg-cloud" : "hover:bg-cloud",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-3 bottom-3 left-0 w-[3px] origin-center rounded-full bg-lime-ink transition-[scale,opacity] duration-300 ease-[var(--ease-out-soft)]",
          active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0",
        )}
      />
      <button
        type="button"
        onClick={onLocate}
        className="block w-full rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-canopy-600"
      >
        <span className="block kicker text-ink-muted">
          <CategoryLabel category={project.category} withIcon={false} className="text-inherit" />
          <span aria-hidden="true"> · </span>
          {project.region}
        </span>
        <span
          className={cn(
            "mt-0.5 block leading-snug font-semibold transition-[color,translate] duration-200",
            active ? "translate-x-1 text-canopy-700" : "text-ink",
          )}
        >
          {project.name}
        </span>
        <span className="mt-1 block truncate text-[0.8125rem] text-ink-muted">
          {project.locality}
        </span>
      </button>
      <div className="mt-2 flex items-center justify-between gap-3">
        <ProjectStatusBadge status={project.status} size="sm" />
        <Link
          href={projectHref(project.slug)}
          className="link-underline text-xs font-semibold text-canopy-600 hover:text-canopy-900"
        >
          View project<span className="sr-only">: {project.name}</span>
        </Link>
      </div>
    </div>
  );
}

/** Mobile: a floating pill to switch between list and map. */
function FloatingSwitch({
  href,
  label,
  icon,
  onClick,
  stay = false,
}: {
  href: Route;
  label: string;
  icon: "map" | "list";
  onClick?: () => void;
  /** Keep it on screen while scrolling (over the full-height map, which does not scroll). */
  stay?: boolean;
}) {
  const Icon = icon === "map" ? MapIcon : List;
  const docked = useDockVisible();
  const shown = stay || docked;
  return (
    <Link
      href={href}
      scroll={false}
      onClick={onClick}
      data-docked={shown ? "shown" : "hidden"}
      className={cn(
        "fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-1/2 z-30 inline-flex h-12 -translate-x-1/2 items-center gap-2 rounded-full bg-canopy-900 px-5 text-sm font-semibold text-white shadow-float transition-[translate,opacity,background-color] duration-300 hover:bg-canopy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime lg:hidden",
        "data-[docked=hidden]:pointer-events-none data-[docked=hidden]:translate-y-24 data-[docked=hidden]:opacity-0 data-[docked=hidden]:focus-visible:pointer-events-auto data-[docked=hidden]:focus-visible:translate-y-0 data-[docked=hidden]:focus-visible:opacity-100",
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {label}
    </Link>
  );
}
