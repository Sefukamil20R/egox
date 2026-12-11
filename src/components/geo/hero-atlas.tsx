"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialSlug ?? projects[0]?.slug ?? null,
  );
  const stage = useRef<HTMLDivElement>(null);
  const markers = useRef(new Map<string, HTMLElement>());
  const beams = useRef(new Map<string, HTMLElement>());
  const quietFocus = useRef(false);

  // Each project's beam of light stands on its marker. The map plane drifts
  // in 3D, so the beams follow their markers every frame while the hero is on
  // screen (nine positions read per frame), and stop when it is not.
  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    let frame = 0;
    let visible = true;
    const place = () => {
      const box = root.getBoundingClientRect();
      for (const [slug, beam] of beams.current) {
        const marker = markers.current.get(slug);
        if (!marker) continue;
        const r = marker.getBoundingClientRect();
        beam.style.transform = `translate(${r.left + r.width / 2 - box.left}px, ${r.top + r.height / 2 - box.top}px)`;
        beam.style.opacity = "1";
      }
    };
    const loop = () => {
      place();
      if (visible) frame = requestAnimationFrame(loop);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(loop);
    });
    observer.observe(root);
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
    };
  }, []);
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

  const selected = projects.find((project) => project.slug === selectedSlug) ?? null;
  const position = selected ? atlasPercent(selected) : null;
  const cardOnLeft = position ? position.left > 52 : false;
  const close = () => {
    const slug = selectedSlug;
    setIntroDone(true);
    setSelectedSlug(null);
    // Focus returns to the marker without choosing it again.
    quietFocus.current = true;
    if (slug) markers.current.get(slug)?.focus();
    quietFocus.current = false;
  };

  return (
    <div className="flex flex-col gap-6">
      <div ref={stage} className="atlas-stage relative mx-auto w-full max-w-[40rem] lg:max-w-none">
        <div className="atlas-plane">
          <div className="atlas-slab">
            <AtlasSvg tone="dark" highlightRegion={selected?.region} />
          </div>

          <ul
            aria-label="Projects on the map"
            className="absolute inset-0 [transform-style:preserve-3d]"
          >
            {projects.map((project) => {
              const { left, top } = atlasPercent(project);
              const isSelected = project.slug === selected?.slug;
              const color = PROJECT_STATUS_COLOR[project.status].dark;
              return (
                <li
                  key={project.slug}
                  className="absolute [transform-style:preserve-3d]"
                  style={{ left: `${left}%`, top: `${top}%` }}
                >
                  <div
                    className="absolute"
                    style={{
                      animation: `plant 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2) calc(var(--intro-delay, 0s) + ${0.55 + (plantOrder.get(project.slug) ?? 0) * 0.11}s) both`,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-3 -left-3 size-6 rounded-full border-2"
                      style={{
                        borderColor: color,
                        opacity: 0,
                        animation: `plant-ripple 1s var(--ease-out-soft) calc(var(--intro-delay, 0s) + ${0.6 + (plantOrder.get(project.slug) ?? 0) * 0.11}s) both`,
                      }}
                    />
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${project.name}, ${PROJECT_STATUS_INFO[project.status].label.toLowerCase()}`}
                      ref={(node) => {
                        if (node) markers.current.set(project.slug, node);
                        else markers.current.delete(project.slug);
                      }}
                      onClick={() => choose(project.slug)}
                      onFocus={() => {
                        if (!quietFocus.current) choose(project.slug);
                      }}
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 translate-y-1 rounded-lg bg-canopy-950/95 px-2.5 py-1.5 text-left whitespace-nowrap opacity-0 shadow-float ring-1 ring-white/10 transition-[opacity,translate] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 sm:block"
                      >
                        <span className="block text-[0.8125rem] font-semibold text-white">
                          {project.name}
                        </span>
                        <span className="block text-xs text-mint">
                          {project.locality}, {project.region}
                        </span>
                      </span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5]">
          {projects
            .filter((project) => project.treeCount > 0)
            .map((project) => {
              const color = PROJECT_STATUS_COLOR[project.status].dark;
              return (
                <span
                  key={project.slug}
                  ref={(node) => {
                    if (node) beams.current.set(project.slug, node);
                    else beams.current.delete(project.slug);
                  }}
                  className="absolute top-0 left-0 opacity-0"
                >
                  <span
                    className="atlas-beam"
                    style={{
                      height: `${Math.min(14 + project.treeCount * 16, 76)}px`,
                      background: `linear-gradient(to top, ${color}, transparent)`,
                      boxShadow: `0 0 12px ${color}`,
                      animationDelay: `calc(var(--intro-delay, 0s) + ${0.8 + (plantOrder.get(project.slug) ?? 0) * 0.11}s)`,
                    }}
                  />
                </span>
              );
            })}
        </div>
        {selected && position && (
          <div
            key={selected.slug}
            className={cn(
              "pointer-events-none absolute z-10 hidden w-[19rem] -translate-y-1/2 lg:block",
              cardOnLeft ? "-translate-x-[calc(100%+2.25rem)]" : "translate-x-9",
            )}
            style={{
              left: `${position.left}%`,
              top: `${Math.min(Math.max(position.top, 24), 76)}%`,
            }}
          >
            <SelectedCard project={selected} intro={!introDone} onClose={close} />
          </div>
        )}
      </div>

      {selected && (
        <div className="lg:hidden" key={selected.slug}>
          <SelectedCard project={selected} intro={!introDone} onClose={close} panel />
        </div>
      )}

      <ul
        aria-label="Status key"
        className="grid grid-cols-2 gap-x-6 gap-y-2.5 px-1 text-[0.8125rem] text-mint motion-safe:animate-[intro-up_0.5s_var(--ease-out-soft)_calc(var(--intro-delay,0s)_+_1.9s)_both] sm:flex sm:flex-wrap sm:justify-center sm:px-0"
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
        <li className="col-span-2 flex items-center gap-2 sm:col-span-1 sm:ml-2">
          <span
            aria-hidden="true"
            className="h-3 w-[3px] rounded-full bg-gradient-to-t from-lime to-transparent"
          />
          Beam height: trees recorded
        </li>
      </ul>
    </div>
  );
}

function SelectedCard({
  project,
  intro,
  onClose,
  panel = false,
}: {
  project: AtlasProject;
  intro: boolean;
  onClose: () => void;
  /** On phones: a bottom panel under the map, with a handle. */
  panel?: boolean;
}) {
  return (
    <article
      aria-label={`${project.name}, selected on the map`}
      className={cn(
        "pointer-events-auto relative rounded-2xl border border-lime/20 bg-canopy-900/95 p-5 shadow-glow backdrop-blur",
        panel && "rounded-t-[1.75rem] pt-6",
        intro
          ? "motion-safe:animate-[intro-up_0.6s_var(--ease-out-soft)_calc(var(--intro-delay,0s)_+_1.65s)_both]"
          : "animate-in duration-300 ease-[var(--ease-out-soft)] fade-in slide-in-from-bottom-2 zoom-in-[0.97]",
      )}
    >
      {panel && (
        <span
          aria-hidden="true"
          className="absolute top-2.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/20"
        />
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close project card"
        className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full text-mint transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:ring-2 focus-visible:ring-lime focus-visible:outline-none"
      >
        <X aria-hidden="true" className="size-4" />
      </button>
      <p className="pr-8 text-[0.8125rem] font-medium text-mint">
        {PROJECT_CATEGORY_INFO[project.category].label} · {project.locality}, {project.region}
      </p>
      <h2 className="mt-2 pr-6 font-display text-[1.375rem] leading-[1.12] font-semibold tracking-tight text-white">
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
        View project
        <ArrowRight
          aria-hidden="true"
          className="size-4 transition-transform duration-200 group-hover:translate-x-1"
        />
      </Link>
    </article>
  );
}
