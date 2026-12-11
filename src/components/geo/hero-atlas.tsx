"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PROJECT_STATUS_COLOR, ProjectStatusBadge } from "@/components/ui/status-badge";
import { PROJECT_CATEGORY_INFO, PROJECT_STATUS_INFO, PROJECT_STATUSES } from "@/domain/project";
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
 * opens its card, and a status key sits beneath. The full project list is one
 * click away, so the map is never the only way in.
 */
export function HeroAtlas({
  projects,
  initialSlug,
}: {
  projects: AtlasProject[];
  initialSlug?: string;
}) {
  const [selectedSlug, setSelectedSlug] = useState(initialSlug ?? projects[0]?.slug);
  // The first card waits for the intro; later choices appear straight away.
  const [introDone, setIntroDone] = useState(false);
  const choose = (slug: string) => {
    setIntroDone(true);
    setSelectedSlug(slug);
  };
  // Projects are planted on the map in the order they started; planned ones last.
  const plantOrder = new Map(
    [...projects]
      .sort((a, b) => (a.startDate ?? "9999").localeCompare(b.startDate ?? "9999"))
      .map((project, index) => [project.slug, index]),
  );

  const selected = projects.find((project) => project.slug === selectedSlug) ?? projects[0];

  const position = selected ? atlasPercent(selected) : null;
  const cardOnLeft = position ? position.left > 52 : false;

  return (
    <div className="flex flex-col gap-6">
      <div className="relative mx-auto w-full max-w-[40rem] lg:max-w-none">
        <div className="motion-safe:animate-[intro-map_0.9s_var(--ease-out-soft)_both]">
          <AtlasSvg tone="dark" highlightRegion={selected?.region} />
        </div>

        <ul aria-label="Projects on the map" className="absolute inset-0">
          {projects.map((project) => {
            const { left, top } = atlasPercent(project);
            const isSelected = project.slug === selected?.slug;
            const color = PROJECT_STATUS_COLOR[project.status].dark;
            return (
              <li
                key={project.slug}
                className="absolute"
                style={{
                  left: `${left}%`,
                  top: `${top}%`,
                  animation: `plant 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2) ${0.55 + (plantOrder.get(project.slug) ?? 0) * 0.11}s both`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-3 -left-3 size-6 rounded-full border-2"
                  style={{
                    borderColor: color,
                    opacity: 0,
                    animation: `plant-ripple 1s var(--ease-out-soft) ${0.6 + (plantOrder.get(project.slug) ?? 0) * 0.11}s both`,
                  }}
                />
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${project.name}, ${PROJECT_STATUS_INFO[project.status].label.toLowerCase()}`}
                  onClick={() => choose(project.slug)}
                  onFocus={() => choose(project.slug)}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-3"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 m-auto size-7 rounded-full opacity-20 transition-transform duration-300 group-hover:scale-125"
                    style={{ backgroundColor: color }}
                  />
                  {project.status === "in_progress" && (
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
            <SelectedCard project={selected} intro={!introDone} />
          </div>
        )}
      </div>

      {selected && (
        <div className="lg:hidden" key={selected.slug}>
          <SelectedCard project={selected} intro={!introDone} />
        </div>
      )}

      <ul
        aria-label="Status key"
        className="grid grid-cols-2 gap-x-6 gap-y-2.5 px-1 text-[0.8125rem] text-mint motion-safe:animate-[intro-up_0.5s_var(--ease-out-soft)_1.9s_both] sm:flex sm:flex-wrap sm:justify-center sm:px-0"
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
  );
}

function SelectedCard({ project, intro }: { project: AtlasProject; intro: boolean }) {
  return (
    <article
      className={cn(
        "pointer-events-auto rounded-2xl border border-lime/20 bg-canopy-900/95 p-5 shadow-glow backdrop-blur",
        intro
          ? "motion-safe:animate-[intro-up_0.6s_var(--ease-out-soft)_1.65s_both]"
          : "animate-in duration-300 zoom-in-95 fade-in",
      )}
    >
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
