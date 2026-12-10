/**
 * Tree directory filters, parsed from URL search parameters.
 *
 * Like the project filters, they live in the URL so a filtered view can be
 * shared and works without JavaScript. Unknown or malformed values are dropped
 * rather than rejected.
 */
import { ETHIOPIA_REGIONS, type EthiopiaRegion } from "@/config/ethiopia";
import { PROJECT_SLUG_PATTERN } from "./identifiers";
import { MAX_QUERY_LENGTH, type RawSearchParams } from "./project-filters";
import { TREE_STATUSES, type TreeStatus } from "./tree";

export type TreeFilters = {
  /** Free-text search across ID, species, common name, place, project and planter. */
  query?: string;
  status?: TreeStatus;
  region?: EthiopiaRegion;
  /** Slug of the tree's project. */
  project?: string;
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function oneOf<T extends string>(allowed: readonly T[], value: string | undefined): T | undefined {
  return allowed.find((item) => item === value);
}

/** Per-option result counts shown in the directory's filter menus. */
export type TreeFacets = {
  status: Record<TreeStatus, number>;
  region: [region: string, count: number][];
  project: { slug: string; name: string; count: number }[];
};

export function parseTreeFilters(params: RawSearchParams): TreeFilters {
  const filters: TreeFilters = {};
  const query = first(params.q)?.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
  if (query) filters.query = query;
  const status = oneOf(TREE_STATUSES, first(params.status));
  if (status) filters.status = status;
  const region = oneOf(ETHIOPIA_REGIONS, first(params.region));
  if (region) filters.region = region;
  const project = first(params.project);
  if (project && project.length <= 120 && PROJECT_SLUG_PATTERN.test(project)) {
    filters.project = project;
  }
  return filters;
}

/** Serialises filters into a query string ("" when there are none), in a stable order. */
export function treeFiltersToQueryString(filters: TreeFilters): string {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.status) params.set("status", filters.status);
  if (filters.region) params.set("region", filters.region);
  if (filters.project) params.set("project", filters.project);
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function hasActiveTreeFilters(filters: TreeFilters): boolean {
  return Boolean(filters.query || filters.status || filters.region || filters.project);
}
