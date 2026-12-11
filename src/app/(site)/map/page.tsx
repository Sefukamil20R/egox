import type { Metadata, Route } from "next";
import Link from "next/link";
import { DirectoryResults } from "@/components/projects/directory-results";
import { todayCalendarDate } from "@/domain/calendar-date";
import { ProjectFilters } from "@/components/projects/project-filters";
import { parseProjectFilters, projectFiltersToQueryString } from "@/domain/project-filters";
import { loadDirectory } from "@/server/directory";
import { getServerEnv } from "@/server/env";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Project map",
  description:
    "Every environmental project on an interactive map of Ethiopia, with its regions, lakes and rivers. Filter by category, status and region.",
};

/**
 * The interactive map, composed like the rest of the site: a page header and
 * filters in the page container, then one framed workspace (project list
 * beside the map) that fills the rest of the screen below the site header.
 */
export default async function MapPage({ searchParams }: PageProps<"/map">) {
  const filters = parseProjectFilters(await searchParams);
  const { results, facets } = await loadDirectory(filters);
  const filterQuery = projectFiltersToQueryString(filters);

  return (
    <div className="page-container flex h-[calc(100dvh-4.5rem)] min-h-[38rem] flex-col pt-5 pb-[5.5rem] md:pt-8 lg:pb-8">
      <header>
        <div>
          <h1 className="font-display text-display-sm font-semibold text-ink md:text-display-md">
            Project map
          </h1>
          <p className="mt-1.5 hidden max-w-2xl text-[0.9375rem] text-ink-soft sm:block">
            Every project at its site, over Ethiopia&apos;s regions, lakes and rivers. Choose a
            marker or a name to see its stage and trees.
          </p>
        </div>
      </header>
      <div className="relative z-30 mt-4 md:mt-5">
        <ProjectFilters filters={filters} facets={facets} view="map" />
      </div>
      <section
        aria-label="Map and results"
        className="relative mt-4 min-h-0 flex-1 overflow-hidden rounded-card border border-line bg-white shadow-soft md:mt-5"
      >
        <DirectoryResults
          projects={results}
          view="map"
          filterQuery={filterQuery}
          focusRegion={filters.region ?? null}
          mapStyleUrl={getServerEnv().mapStyleUrl}
          today={todayCalendarDate()}
          emptyState={
            <div className="flex h-full flex-col items-center justify-center bg-cloud px-6 text-center">
              <p className="font-display text-display-sm font-semibold text-ink">
                No projects match
              </p>
              <p className="mx-auto mt-2 max-w-md text-ink-soft">
                Try a shorter search or remove a filter.
              </p>
              <Link
                href={"/map" as Route}
                scroll={false}
                className={buttonVariants({ className: "mt-7" })}
              >
                Clear filters
              </Link>
            </div>
          }
        />
      </section>
    </div>
  );
}
