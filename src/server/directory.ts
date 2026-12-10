import "server-only";
import type { FilterFacets } from "@/components/projects/project-filters";
import { ETHIOPIA_REGIONS } from "@/config/ethiopia";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/domain/project";
import { type ProjectFilters } from "@/domain/project-filters";
import type { ProjectSummary } from "@/domain/records";
import { getDb } from "@/server/db";
import { listProjects } from "@/server/repositories/projects";

function without(filters: ProjectFilters, key: keyof ProjectFilters): ProjectFilters {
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

/**
 * Everything the project directory and the map page show for a set of
 * filters: the matching projects, all projects, and per-option counts. Each
 * facet counts the projects that would match if only that facet changed.
 */
export async function loadDirectory(filters: ProjectFilters) {
  const db = await getDb();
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
  return { results, all, facets };
}
