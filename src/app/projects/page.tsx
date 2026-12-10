import { SearchX } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { DirectoryResults } from "@/components/projects/directory-results";
import { type FilterFacets, ProjectFilters } from "@/components/projects/project-filters";
import { ETHIOPIA_REGIONS } from "@/config/ethiopia";
import { parseDirectoryView, withDirectoryView } from "@/domain/directory-view";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/domain/project";
import {
  hasActiveFilters,
  parseProjectFilters,
  type ProjectFilters as Filters,
  projectFiltersToQueryString,
} from "@/domain/project-filters";
import type { ProjectSummary } from "@/domain/records";
import { getDb } from "@/server/db";
import { getServerEnv } from "@/server/env";
import { listProjects } from "@/server/repositories/projects";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Search environmental initiatives across Ethiopia by name and place, filter them by category, status and region, and see them on the map.",
};

function without(filters: Filters, key: keyof Filters): Filters {
  const { [key]: _removed, ...rest } = filters;
  return rest;
}

function tally<K extends string>(
  keys: readonly K[],
  projects: ProjectSummary[],
  pick: (p: ProjectSummary) => K,
) {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  for (const project of projects) counts[pick(project)] += 1;
  return counts;
}

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const params = await searchParams;
  const filters = parseProjectFilters(params);
  const view = parseDirectoryView(params.view);
  const db = await getDb();

  // Each facet counts the projects that would match if only that facet changed.
  const [results, all, byCategory, byStatus, byRegion] = await Promise.all([
    listProjects(db, filters),
    listProjects(db),
    listProjects(db, without(filters, "category")),
    listProjects(db, without(filters, "status")),
    listProjects(db, without(filters, "region")),
  ]);

  const regionCounts = tally(ETHIOPIA_REGIONS, byRegion, (p) => p.region);
  const facets: FilterFacets = {
    category: tally(PROJECT_CATEGORIES, byCategory, (p) => p.category),
    status: tally(PROJECT_STATUSES, byStatus, (p) => p.status),
    region: ETHIOPIA_REGIONS.filter(
      (region) => regionCounts[region] > 0 || region === filters.region,
    ).map((region) => [region, regionCounts[region]]),
  };

  const filterQuery = projectFiltersToQueryString(filters);
  const filtered = hasActiveFilters(filters);
  const regionTotal = new Set(all.map((project) => project.region)).size;

  return (
    <>
      <header className="page-container pt-10 md:pt-14">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="font-display text-display-xl font-semibold text-ink">Projects</h1>
            <p className="mt-3 max-w-xl text-lede text-ink-soft">
              Environmental initiatives across Ethiopia, by category, stage and region.
            </p>
          </div>
          <p className="text-sm text-ink-muted md:pb-2">
            {all.length} projects · {regionTotal} regions · {PROJECT_CATEGORIES.length} categories
          </p>
        </div>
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
                className="mt-7 inline-flex h-11 items-center rounded-full bg-canopy-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-canopy-700"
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
