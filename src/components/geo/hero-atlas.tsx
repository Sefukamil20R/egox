"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PROJECT_STATUS_COLOR, ProjectStatusBadge } from "@/components/ui/status-badge";
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_INFO,
  PROJECT_STATUS_INFO,
  PROJECT_STATUSES,
  type ProjectCategory,
} from "@/domain/project";
import { treeCountLabel } from "@/domain/project-copy";
import type { ProjectSummary } from "@/domain/records";
import { projectHref } from "@/components/projects/links";
import { cn } from "@/lib/utils";
import { atlasPercent } from "./atlas-geometry";
import { AtlasSvg } from "./atlas-svg";

export type AtlasProject = Pick<
  ProjectSummary,
  | "slug"
  | "name"
  | "category"
  | "status"
  | "region"
  | "locality"
  | "latitude"
  | "longitude"
  | "treeCount"
  | "startDate"
  | "endDate"
>;

/**
 * The homepage atlas: every project on the map of Ethiopia. Choosing a marker
 * opens its card; category chips narrow the markers. The full project list is
 * one click away, so the map is never the only way in.
 */
export function HeroAtlas({
  projects,
  initialSlug,
}: {
  projects: AtlasProject[];
  initialSlug?: string;
}) {
  const [category, setCategory] = useState<ProjectCategory | null>(null);
  const [selectedSlug, setSelectedSlug] = useState(initialSlug ?? projects[0]?.slug);

  const visible = (project: AtlasProject) => !category || project.category === category;
  const selected =
    projects.find((project) => project.slug === selectedSlug && visible(project)) ??
    projects.find(visible);

  const categories = PROJECT_CATEGORIES.filter((key) =>
    projects.some((project) => project.category === key),
  );

  function chooseCategory(next: ProjectCategory | null) {
    setCategory(next);
    const current = projects.find((project) => project.slug === selectedSlug);
    if (next && current?.category !== next) {
      setSelectedSlug(projects.find((project) => project.category === next)?.slug);
    }
  }

  const position = selected ? atlasPercent(selected) : null;
  const cardOnLeft = position ? position.left > 52 : false;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative mx-auto w-full max-w-[40rem] lg:max-w-none">
        <AtlasSvg tone="dark" highlightRegion={selected?.region} />

        <ul aria-label="Projects on the map" className="absolute inset-0">
          {projects.map((project) => {
            const { left, top } = atlasPercent(project);
            const isSelected = project.slug === selected?.slug;
            const isVisible = visible(project);
            const color = PROJECT_STATUS_COLOR[project.status].dark;
            return (
              <li
                key={project.slug}
                aria-hidden={!isVisible || undefined}
                className="absolute"
                style={{ left: `${left}%`, top: `${top}%` }}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  disabled={!isVisible}
                  aria-label={`${project.name}, ${PROJECT_STATUS_INFO[project.status].label.toLowerCase()}`}
                  onClick={() => setSelectedSlug(project.slug)}
                  onFocus={() => setSelectedSlug(project.slug)}
                  className={cn(
                    "group absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-3 transition-opacity duration-300",
                    !isVisible && "pointer-events-none opacity-20",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 m-auto size-7 rounded-full opacity-20 transition-transform duration-300 group-hover:scale-125"
                    style={{ backgroundColor: color }}
                  />
                  {project.status === "in_progress" && isVisible && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 m-auto size-3 animate-pulse-ring rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative block size-3 rounded-full transition-transform duration-300",
                      isSelected && "scale-125",
                    )}
                    style={
                      project.status === "planned"
                        ? { boxShadow: `inset 0 0 0 2.5px ${color}` }
                        : { backgroundColor: color }
                    }
                  />
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 m-auto size-8 rounded-full border-[1.5px]"
                      style={{ borderColor: color }}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>

        {selected && position && (
          <div
            key={selected.slug}
            className={cn(
              "pointer-events-none absolute z-10 hidden w-[19rem] -translate-y-1/2 lg:block",
              cardOnLeft ? "-translate-x-[calc(100%+2.25rem)]" : "translate-x-9",
            )}
            style={{
              left: `${position.left}%`,
              top: `${Math.min(Math.max(position.top, 22), 78)}%`,
            }}
          >
            <SelectedCard project={selected} />
          </div>
        )}
      </div>

      {selected && (
        <div className="lg:hidden" key={selected.slug}>
          <SelectedCard project={selected} />
        </div>
      )}

      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div
          role="group"
          aria-label="Show projects by category"
          className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 pb-1 md:mx-0 md:flex-wrap md:px-0"
        >
          <Chip
            pressed={category === null}
            onClick={() => chooseCategory(null)}
            count={projects.length}
          >
            All projects
          </Chip>
          {categories.map((key) => (
            <Chip
              key={key}
              pressed={category === key}
              onClick={() => chooseCategory(key)}
              count={projects.filter((project) => project.category === key).length}
            >
              {PROJECT_CATEGORY_INFO[key].label}
            </Chip>
          ))}
        </div>
        <ul
          aria-label="Status key"
          className="flex flex-wrap gap-x-5 gap-y-2 text-[0.8125rem] text-mint"
        >
          {PROJECT_STATUSES.map((status) => {
            const color = PROJECT_STATUS_COLOR[status].dark;
            return (
              <li key={status} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={
                    status === "planned"
                      ? { boxShadow: `inset 0 0 0 2px ${color}` }
                      : { backgroundColor: color }
                  }
                />
                {PROJECT_STATUS_INFO[status].label}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Chip({
  pressed,
  onClick,
  count,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-all duration-200",
        pressed
          ? "border-lime bg-lime text-canopy-950"
          : "border-white/[0.08] bg-white/[0.05] text-mint hover:border-white/20 hover:text-white",
      )}
    >
      {children}
      <span className={cn("font-mono text-xs", pressed ? "text-canopy-800" : "text-mint-muted")}>
        {count}
      </span>
    </button>
  );
}

function SelectedCard({ project }: { project: AtlasProject }) {
  return (
    <article className="pointer-events-auto animate-in rounded-2xl border border-lime/20 bg-canopy-900/95 p-5 shadow-glow backdrop-blur duration-300 zoom-in-95 fade-in">
      <p className="kicker text-mint">
        {PROJECT_CATEGORY_INFO[project.category].label} · {project.region}
      </p>
      <h2 className="mt-2 font-display text-[1.375rem] leading-[1.12] font-semibold tracking-tight text-white">
        {project.name}
      </h2>
      <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <ProjectStatusBadge status={project.status} size="sm" surface="dark" />
        <span className="text-[0.8125rem] text-mint">
          {treeCountLabel(project, project.treeCount)}
        </span>
      </div>
      <Link
        href={projectHref(project.slug)}
        className="group mt-4 flex items-center justify-between border-t border-white/[0.08] pt-3.5 text-sm font-semibold text-lime"
      >
        Open project
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform duration-200 group-hover:translate-x-1"
        />
      </Link>
    </article>
  );
}
