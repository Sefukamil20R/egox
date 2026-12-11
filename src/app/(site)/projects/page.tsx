import { SearchX } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DirectoryResults } from "@/components/projects/directory-results";
import { PROJECT_STATUS_TONE, StatusDot } from "@/components/ui/status-badge";
import { todayCalendarDate } from "@/domain/calendar-date";
import { ProjectFilters } from "@/components/projects/project-filters";
import { parseDirectoryView, withDirectoryView } from "@/domain/directory-view";
import { PROJECT_STATUS_INFO, PROJECT_STATUSES } from "@/domain/project";
import {
  hasActiveFilters,
  parseProjectFilters,
  projectFiltersToQueryString,
} from "@/domain/project-filters";
import { loadDirectory } from "@/server/directory";
import { getServerEnv } from "@/server/env";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Search environmental initiatives across Ethiopia by name and place, filter them by category, status and region, and see them on the map.",
};

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const params = await searchParams;
  const filters = parseProjectFilters(params);
  const view = parseDirectoryView(params.view);
  const filterQuery = projectFiltersToQueryString(filters);
  // The map layout is its own page; old links keep working.
  if (view === "map") redirect(`/map${filterQuery}` as Route);

  const { results, all, facets } = await loadDirectory(filters);
  const filtered = hasActiveFilters(filters);
  const regionTotal = new Set(all.map((project) => project.region)).size;

  return (
    <>
      <header className="page-container grid grid-cols-1 gap-8 pt-10 md:pt-14 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-7">
          <h1 className="font-display text-display-xl font-semibold text-ink">Projects</h1>
          <p className="mt-4 max-w-xl text-lede text-ink-soft">
            Every project E-GOX records in Ethiopia: what it does, where it is and how far it has
            got. Search by name or place, or narrow the list by kind of work, stage and region.
          </p>
        </div>
        <nav aria-labelledby="by-stage" className="lg:col-span-5">
          <p id="by-stage" className="text-sm text-ink-muted">
            <span className="font-semibold text-ink">By stage.</span> {all.length} projects in{" "}
            {regionTotal} regions
          </p>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {PROJECT_STATUSES.map((status) => {
              const count = all.filter((project) => project.status === status).length;
              const active = filters.status === status;
              const query = projectFiltersToQueryString({
                ...filters,
                status: active ? undefined : status,
              });
              return (
                <li key={status}>
                  <Link
                    href={`/projects${withDirectoryView(query, view)}` as Route}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    title={PROJECT_STATUS_INFO[status].description}
                    className={
                      active
                        ? "flex h-11 items-center gap-2.5 rounded-xl border border-canopy-900 bg-canopy-900 px-3.5 text-sm font-medium text-white"
                        : "flex h-11 items-center gap-2.5 rounded-xl border border-line px-3.5 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-cloud"
                    }
                  >
                    <StatusDot
                      tone={PROJECT_STATUS_TONE[status]}
                      surface={active ? "dark" : "light"}
                    />
                    {PROJECT_STATUS_INFO[status].label}
                    <span
                      className={
                        active ? "ml-auto text-mint" : "ml-auto text-ink-muted tabular-nums"
                      }
                    >
                      {count}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <div className="sticky top-[4.5rem] z-30 mt-8 border-b border-line bg-white/90 backdrop-blur-xl">
        <div className="page-container py-3">
          <ProjectFilters filters={filters} facets={facets} view={view} />
        </div>
      </div>

      <section
        id="results"
        aria-labelledby="results-heading"
        className="page-container scroll-mt-40 pt-6 pb-24"
      >
        <h2 id="results-heading" className="sr-only">
          Results
        </h2>
        <p role="status" className="mb-4 text-sm text-ink-muted">
          {filtered ? (
            <>
              <strong className="font-semibold text-ink">{results.length}</strong> of {all.length}{" "}
              projects match
            </>
          ) : (
            <>
              Showing all <strong className="font-semibold text-ink">{all.length}</strong> projects
            </>
          )}
        </p>
        <DirectoryResults
          projects={results}
          view={view}
          filterQuery={filterQuery}
          focusRegion={filters.region ?? null}
          mapStyleUrl={getServerEnv().mapStyleUrl}
          today={todayCalendarDate()}
          emptyState={
            <div className="flex flex-col items-center rounded-card bg-cloud px-6 py-20 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-ink-muted shadow-soft">
                <SearchX aria-hidden="true" className="size-5" />
              </span>
              <p className="mt-5 font-display text-display-sm font-semibold text-ink">
                No projects match
              </p>
              <p className="mx-auto mt-2 max-w-md text-ink-soft">
                Try a shorter search or remove a filter. The counts in each menu show how many
                projects an option would leave.
              </p>
              <Link
                href={`/projects${withDirectoryView("", view)}` as Route}
                scroll={false}
                className={buttonVariants({ className: "mt-7" })}
              >
                Clear filters
              </Link>
            </div>
          }
        />
      </section>
    </>
  );
}
