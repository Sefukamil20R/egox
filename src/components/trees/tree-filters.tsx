"use client";

import { LoaderCircle, Search } from "lucide-react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FilterMenu } from "@/components/ui/filter-menu";
import { MAX_QUERY_LENGTH } from "@/domain/project-filters";
import { TREE_STATUS_INFO, TREE_STATUSES } from "@/domain/tree";
import {
  hasActiveTreeFilters,
  parseTreeFilters,
  type TreeFacets,
  type TreeFilters as Filters,
  treeFiltersToQueryString,
} from "@/domain/tree-filters";

const SEARCH_DELAY_MS = 300;
const TREE_UNIT: [string, string] = ["tree", "trees"];

type Values = { query: string; status: string; region: string; project: string };

function toValues(filters: Filters): Values {
  return {
    query: filters.query ?? "",
    status: filters.status ?? "",
    region: filters.region ?? "",
    project: filters.project ?? "",
  };
}

function toFilters(values: Values): Filters {
  return parseTreeFilters({
    q: values.query,
    status: values.status,
    region: values.region,
    project: values.project,
  });
}

/**
 * Tree directory toolbar: search, then status, region and project menus. The
 * URL is the source of truth; without JavaScript the search still submits.
 */
export function TreeFilters({ filters, facets }: { filters: Filters; facets: TreeFacets }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const urlKey = treeFiltersToQueryString(filters);
  const [syncedKey, setSyncedKey] = useState(urlKey);
  const [values, setValues] = useState<Values>(() => toValues(filters));
  if (urlKey !== syncedKey) {
    setSyncedKey(urlKey);
    const next = toValues(filters);
    const localQueryMatches = toFilters(values).query === filters.query;
    setValues({ ...next, query: localQueryMatches ? values.query : next.query });
  }

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  function navigate(next: Values, history: "push" | "replace" = "push") {
    clearTimeout(searchTimer.current);
    const href = `/trees${treeFiltersToQueryString(toFilters(next))}` as Route;
    startTransition(() => router[history](href, { scroll: false }));
  }

  function choose(field: Exclude<keyof Values, "query">, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    navigate(next);
  }

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <form
        action="/trees"
        method="get"
        role="search"
        aria-label="Search trees"
        className="relative lg:w-[24rem] lg:shrink-0"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(values);
        }}
      >
        <label htmlFor="tree-search" className="sr-only">
          Search trees by ID, species, place or project
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
        />
        <input
          id="tree-search"
          type="search"
          name="q"
          value={values.query}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search by ID, species, place or project"
          autoComplete="off"
          onChange={(event) => {
            const next = { ...values, query: event.target.value };
            setValues(next);
            clearTimeout(searchTimer.current);
            searchTimer.current = setTimeout(() => navigate(next, "replace"), SEARCH_DELAY_MS);
          }}
          className="h-11 w-full rounded-full border border-transparent bg-cloud pr-10 pl-11 text-[0.9375rem] text-ink transition-colors placeholder:text-ink-muted hover:border-line-strong focus-visible:border-canopy-600 focus-visible:bg-white focus-visible:outline-none [&::-webkit-search-cancel-button]:cursor-pointer"
        />
        {isPending && (
          <LoaderCircle
            aria-hidden="true"
            className="absolute top-1/2 right-4 size-4 -translate-y-1/2 animate-spin text-ink-muted"
          />
        )}
      </form>

      <div className="-mx-5 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-5 py-0.5 md:mx-0 md:px-0 lg:flex-1">
        <FilterMenu
          label="Status"
          allLabel="Any status"
          unit={TREE_UNIT}
          value={values.status}
          onChange={(value) => choose("status", value)}
          options={TREE_STATUSES.map((status) => ({
            value: status,
            label: TREE_STATUS_INFO[status].label,
            count: facets.status[status],
          }))}
        />
        <FilterMenu
          label="Region"
          allLabel="All regions"
          unit={TREE_UNIT}
          value={values.region}
          onChange={(value) => choose("region", value)}
          options={facets.region.map(([region, count]) => ({
            value: region,
            label: region,
            count,
          }))}
        />
        <FilterMenu
          label="Project"
          allLabel="All projects"
          unit={TREE_UNIT}
          value={values.project}
          onChange={(value) => choose("project", value)}
          options={facets.project.map(({ slug, name, count }) => ({
            value: slug,
            label: name,
            count,
          }))}
        />
        {hasActiveTreeFilters(filters) && (
          <button
            type="button"
            onClick={() => {
              const cleared = { query: "", status: "", region: "", project: "" };
              setValues(cleared);
              navigate(cleared);
            }}
            className="ml-1 h-10 shrink-0 rounded-full px-3 text-sm font-semibold text-canopy-600 transition-colors hover:bg-cloud hover:text-canopy-900"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
