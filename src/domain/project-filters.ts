/**
 * Project directory filters, parsed from URL search parameters.
 *
 * Filters live in the URL so a filtered view can be shared, bookmarked and used
 * without JavaScript. Parsing is forgiving: an unknown or malformed value is
 * dropped rather than causing an error, because a visitor may edit the URL by
 * hand or follow an old link.
 */
import { ETHIOPIA_REGIONS, type EthiopiaRegion } from "@/config/ethiopia";
import {
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  type ProjectCategory,
  type ProjectStatus,
} from "./project";

export type ProjectFilters = {
  /** Free-text search across name, summary, locality and region. */
  query?: string;
  category?: ProjectCategory;
  status?: ProjectStatus;
  region?: EthiopiaRegion;
};

export const MAX_QUERY_LENGTH = 80;

type SearchParamValue = string | string[] | undefined;
export type RawSearchParams = Record<string, SearchParamValue>;

function first(value: SearchParamValue): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function oneOf<T extends string>(allowed: readonly T[], value: string | undefined): T | undefined {
  return allowed.find((item) => item === value);
}

export function parseProjectFilters(params: RawSearchParams): ProjectFilters {
  const query = first(params.q)?.replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
  const filters: ProjectFilters = {};
  if (query) filters.query = query;
  const category = oneOf(PROJECT_CATEGORIES, first(params.category));
  if (category) filters.category = category;
  const status = oneOf(PROJECT_STATUSES, first(params.status));
  if (status) filters.status = status;
  const region = oneOf(ETHIOPIA_REGIONS, first(params.region));
  if (region) filters.region = region;
  return filters;
}

/** Serialises filters back into a query string ("" when there are none), in a stable order. */
export function projectFiltersToQueryString(filters: ProjectFilters): string {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.category) params.set("category", filters.category);
  if (filters.status) params.set("status", filters.status);
  if (filters.region) params.set("region", filters.region);
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Number of active filters, excluding the text query (shown on the mobile filter button). */
export function countActiveFilters(filters: ProjectFilters): number {
  return [filters.category, filters.status, filters.region].filter(Boolean).length;
}

export function hasActiveFilters(filters: ProjectFilters): boolean {
  return Boolean(filters.query) || countActiveFilters(filters) > 0;
}

/**
 * Escapes a user query for a SQL LIKE pattern (with ESCAPE '\'), so "%" and "_"
 * are matched literally instead of acting as wildcards.
 */
export function toLikePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}
