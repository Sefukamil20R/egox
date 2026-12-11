"use client";

import { Columns2, LayoutGrid, LoaderCircle, Map as MapIcon, Search } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FilterMenu } from "@/components/ui/filter-menu";
import type { EthiopiaRegion } from "@/config/ethiopia";
import { type DirectoryView, directoryHref } from "@/domain/directory-view";
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_INFO,
  PROJECT_STATUSES,
  PROJECT_STATUS_INFO,
  type ProjectCategory,
  type ProjectStatus,
} from "@/domain/project";
import {
  hasActiveFilters,
  MAX_QUERY_LENGTH,
  parseProjectFilters,
  type ProjectFilters as Filters,
  projectFiltersToQueryString,
} from "@/domain/project-filters";
import { cn } from "@/lib/utils";
import { inputVariants } from "@/components/ui/input";

export type FilterFacets = {
  category: Record<ProjectCategory, number>;
  status: Record<ProjectStatus, number>;
  /** Regions that have at least one matching project, with counts. */
  region: [EthiopiaRegion, number][];
};

type Values = { query: string; category: string; status: string; region: string };

const SEARCH_DELAY_MS = 300;

function toValues(filters: Filters): Values {
  return {
    query: filters.query ?? "",
    category: filters.category ?? "",
    status: filters.status ?? "",
    region: filters.region ?? "",
  };
}

function toFilters(values: Values): Filters {
  return parseProjectFilters({
    q: values.query,
    category: values.category,
    status: values.status,
    region: values.region,
  });
}

/**
 * Directory toolbar: search, category/status/region menus and the view switch.
 * The URL is the single source of truth: results are rendered on the server
 * from it, and changing it (back button, a "clear" link) resets the controls.
 * Without JavaScript the search box still submits as a plain GET form.
 */
export function ProjectFilters({
  filters,
  facets,
  view,
}: {
  filters: Filters;
  facets: FilterFacets;
  view: DirectoryView;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Keep inputs in step with the URL. Local search text is kept while it
  // matches the URL, so trailing spaces are not stripped while typing.
  const urlKey = projectFiltersToQueryString(filters);
  const [syncedKey, setSyncedKey] = useState(urlKey);
  const [values, setValues] = useState<Values>(() => toValues(filters));
  if (urlKey !== syncedKey) {
    setSyncedKey(urlKey);
    const next = toValues(filters);
    const localQueryMatches = toFilters(values).query === filters.query;
    setValues({ ...next, query: localQueryMatches ? values.query : next.query });
  }

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  // Choosing an option adds a history entry, so Back returns to the previous
  // view; typing in the search box replaces it, so each keystroke is not a step.
  function navigate(next: Values, nextView = view, history: "push" | "replace" = "push") {
    clearTimeout(searchTimer.current);
    const href = directoryHref(projectFiltersToQueryString(toFilters(next)), nextView) as Route;
    startTransition(() => router[history](href, { scroll: false }));
  }

  function choose(field: Exclude<keyof Values, "query">, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    navigate(next);
  }

  const filtered = hasActiveFilters(filters);

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
      <form
        action={view === "map" ? "/map" : "/projects"}
        method="get"
        role="search"
        aria-label="Search projects"
        className="relative lg:w-[22rem] lg:shrink-0"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(values);
        }}
      >
        <label htmlFor="project-search" className="sr-only">
          Search projects by name or place
        </label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
        />
        <input
          id="project-search"
          type="search"
          name="q"
          value={values.query}
          maxLength={MAX_QUERY_LENGTH}
          placeholder="Search by name or place"
          autoComplete="off"
          onChange={(event) => {
            const next = { ...values, query: event.target.value };
            setValues(next);
            clearTimeout(searchTimer.current);
            searchTimer.current = setTimeout(
              () => navigate(next, view, "replace"),
              SEARCH_DELAY_MS,
            );
          }}
          className={inputVariants({ surface: "muted", className: "pr-10 pl-11" })}
        />
        {isPending && (
          <LoaderCircle
            aria-hidden="true"
            className="absolute top-1/2 right-4 size-4 -translate-y-1/2 animate-spin text-ink-muted"
          />
        )}
        {view === "list" && <input type="hidden" name="view" value={view} />}
      </form>

      <div className="-mx-5 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-5 py-0.5 md:mx-0 md:px-0 lg:flex-1">
        <FilterMenu
          label="Category"
          allLabel="All categories"
          value={values.category}
          onChange={(value) => choose("category", value)}
          options={PROJECT_CATEGORIES.map((category) => ({
            value: category,
            label: PROJECT_CATEGORY_INFO[category].label,
            count: facets.category[category],
          }))}
        />
        <FilterMenu
          label="Status"
          allLabel="Any status"
          value={values.status}
          onChange={(value) => choose("status", value)}
          options={PROJECT_STATUSES.map((status) => ({
            value: status,
            label: PROJECT_STATUS_INFO[status].label,
            count: facets.status[status],
          }))}
        />
        <FilterMenu
          label="Region"
          allLabel="All regions"
          value={values.region}
          onChange={(value) => choose("region", value)}
          options={facets.region.map(([region, count]) => ({
            value: region,
            label: region,
            count,
          }))}
        />
        {filtered && (
          <button
            type="button"
            onClick={() => {
              const cleared = { query: "", category: "", status: "", region: "" };
              setValues(cleared);
              navigate(cleared);
            }}
            className="ml-1 h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-canopy-600 transition-colors outline-none hover:bg-cloud hover:text-canopy-900 focus-visible:ring-2 focus-visible:ring-canopy-600"
          >
            Clear all
          </button>
        )}
      </div>

      <ViewSwitch view={view} onChange={(next) => navigate(values, next)} />
    </div>
  );
}

const VIEW_OPTIONS: { value: DirectoryView; label: string; icon: typeof MapIcon }[] = [
  { value: "split", label: "List and map", icon: Columns2 },
  { value: "list", label: "Grid", icon: LayoutGrid },
  { value: "map", label: "Map", icon: MapIcon },
];

function ViewSwitch({
  view,
  onChange,
}: {
  view: DirectoryView;
  onChange: (view: DirectoryView) => void;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <div
        role="group"
        aria-label="Layout"
        className="hidden shrink-0 items-center rounded-full bg-cloud p-1 lg:flex"
      >
        {VIEW_OPTIONS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={view === value}
            onClick={() => onChange(value)}
            className={cn(
              "relative inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-semibold transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-canopy-600 active:scale-[0.97]",
              view === value ? "text-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {view === value && (
              <motion.span
                layoutId="directory-view"
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-white shadow-soft"
                transition={{ type: "spring", stiffness: 520, damping: 42, mass: 0.7 }}
              />
            )}
            <Icon aria-hidden="true" className="relative size-4" />
            <span className={cn("relative", value === "split" && "sr-only xl:not-sr-only")}>
              {label}
            </span>
          </button>
        ))}
      </div>
    </MotionConfig>
  );
}
