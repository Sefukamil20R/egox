import { ViewTransition } from "react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { ProjectLocator } from "@/components/geo/project-locator";
import { CategoryLabel } from "@/components/ui/category-label";
import { ProjectStatusBadge } from "@/components/ui/status-badge";
import { treeCountLabel } from "@/domain/project-copy";
import type { ProjectSummary } from "@/domain/records";
import { cn } from "@/lib/utils";
import { projectHref } from "./links";

export { projectHref };

/**
 * Project tile: a close-up of where the work happens, then what it is. The
 * whole tile is one link target; the link is the heading, so screen readers
 * hear the name.
 */
export function ProjectCard({
  project,
  headingLevel = "h3",
  className,
}: {
  project: ProjectSummary;
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  const Heading = headingLevel;
  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-card border border-line bg-white transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:shadow-float has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-canopy-600 motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      <div className="relative">
        <ViewTransition name={`project-map-${project.slug}`}>
          <div>
            <ProjectLocator
              location={project}
              status={project.status}
              caption={project.locality}
              className="aspect-[16/10] transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
            />
          </div>
        </ViewTransition>
        <div className="absolute top-3.5 left-3.5">
          <ProjectStatusBadge status={project.status} size="sm" surface="dark" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="kicker text-ink-muted">
          <CategoryLabel category={project.category} withIcon={false} className="text-inherit" />
          <span aria-hidden="true"> · </span>
          {project.region}
        </p>
        <Heading className="mt-2 font-display text-[1.4375rem] leading-[1.12] font-semibold tracking-tight text-ink">
          <Link
            href={projectHref(project.slug)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {project.name}
          </Link>
        </Heading>
        <p className="mt-2.5 line-clamp-3 text-[0.9375rem] leading-relaxed text-ink-soft">
          {project.summary}
        </p>
        <div className="mt-auto flex items-center justify-between pt-5 text-[0.8125rem] text-ink-muted">
          <span>{treeCountLabel(project, project.treeCount)}</span>
          <ArrowUpRight
            aria-hidden="true"
            className="size-4 text-ink transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </div>
      </div>
    </article>
  );
}
