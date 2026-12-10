import type { Metadata, Route } from "next";
import Link from "next/link";
import { DirectoryResults } from "@/components/projects/directory-results";
import { ProjectFilters } from "@/components/projects/project-filters";
import { parseProjectFilters, projectFiltersToQueryString } from "@/domain/project-filters";
import { loadDirectory } from "@/server/directory";
import { getServerEnv } from "@/server/env";

export const metadata: Metadata = {
  title: "Project map",
  description:
    "Every environmental project on an interactive map of Ethiopia, with its regions, lakes and rivers. Filter by category, status and region.",
};

/**
 * The interactive map: filters across the top, the project list beside the
 * map, and the map filling the rest of the screen below the site header.
 */
export default async function MapPage({ searchParams }: PageProps<"/map">) {
  const filters = parseProjectFilters(await searchParams);
  const { results, facets } = await loadDirectory(filters);
  const filterQuery = projectFiltersToQueryString(filters);

  return (
    <div className="flex h-[calc(100dvh-4.5rem)] min-h-[36rem] flex-col">
      <h1 className="sr-only">Project map</h1>
      <div className="relative z-30 border-b border-line bg-white">
        <div className="px-5 py-3 md:px-8 xl:px-12">
          <ProjectFilters filters={filters} facets={facets} view="map" />
        </div>
      </div>
      <section aria-label="Map and results" className="relative min-h-0 flex-1">
        <DirectoryResults
          projects={results}
          view="map"
          filterQuery={filterQuery}
          focusRegion={filters.region ?? null}
          mapStyleUrl={getServerEnv().mapStyleUrl}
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
                className="mt-7 inline-flex h-11 items-center rounded-full bg-canopy-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-canopy-700"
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
