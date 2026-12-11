import { SearchX } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { treeHref } from "@/components/trees/links";
import { VisitRings } from "@/components/trees/visit-rings";
import { TreeFilters } from "@/components/trees/tree-filters";
import { StatusDot, TREE_STATUS_TONE, TreeStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import type { TreeListItem } from "@/domain/records";
import { ringSeed, type VisitRing } from "@/domain/visit-rings";
import { TREE_STATUS_INFO, TREE_STATUSES } from "@/domain/tree";
import {
  hasActiveTreeFilters,
  parseTreeFilters,
  treeFiltersToQueryString,
} from "@/domain/tree-filters";
import { loadTreeDirectory } from "@/server/tree-directory";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Trees",
  description:
    "Every tree with its own public ID and QR tag: species, planting date, place and its monitoring history.",
};

/** Column layout shared by the header row and every tree row on wide screens. */
const COLUMNS =
  "lg:grid-cols-[minmax(0,2.3fr)_8.5rem_minmax(0,1.7fr)_minmax(0,1.7fr)_6.5rem_7.5rem]";

export default async function TreesPage({ searchParams }: PageProps<"/trees">) {
  const filters = parseTreeFilters(await searchParams);
  const { results, rings, total, conditionTotals, speciesCount, facets } =
    await loadTreeDirectory(filters);
  const filtered = hasActiveTreeFilters(filters);

  return (
    <>
      <header className="page-container grid grid-cols-1 gap-8 pt-10 md:pt-14 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-7">
          <h1 className="font-display text-display-xl font-semibold text-ink">Trees</h1>
          <p className="mt-4 max-w-xl text-lede text-ink-soft">
            The register of every tree E-GOX follows. Each has a permanent ID, a QR tag on the tree
            and a dated record of every monitoring visit.
          </p>
          <p className="mt-3 max-w-xl text-[0.9375rem] text-ink-muted">
            Holding a tag? Type the ID printed under the code, such as EGX-T-W4NZ2A, in the search.
          </p>
        </div>
        <nav aria-labelledby="by-condition" className="lg:col-span-5">
          <p id="by-condition" className="text-sm text-ink-muted">
            <span className="font-semibold text-ink">By condition at the latest visit.</span>{" "}
            {total} trees, {speciesCount} species
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {TREE_STATUSES.map((status) => {
              const active = filters.status === status;
              const query = treeFiltersToQueryString({
                ...filters,
                status: active ? undefined : status,
              });
              return (
                <li key={status}>
                  <Link
                    href={`/trees${query}` as Route}
                    scroll={false}
                    aria-current={active ? "true" : undefined}
                    title={TREE_STATUS_INFO[status].description}
                    className={
                      active
                        ? "flex h-10 items-center gap-2 rounded-xl border border-canopy-900 bg-canopy-900 px-3 text-sm font-medium text-white"
                        : "flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-cloud"
                    }
                  >
                    <StatusDot
                      tone={TREE_STATUS_TONE[status]}
                      surface={active ? "dark" : "light"}
                    />
                    {TREE_STATUS_INFO[status].label}
                    <span className={active ? "text-mint" : "text-ink-muted tabular-nums"}>
                      {conditionTotals[status]}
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
          <TreeFilters filters={filters} facets={facets} />
        </div>
      </div>

      <section aria-labelledby="trees-results" className="page-container pt-6 pb-24">
        <h2 id="trees-results" className="sr-only">
          Results
        </h2>
        <p role="status" className="mb-4 text-sm text-ink-muted">
          {filtered ? (
            <>
              <strong className="font-semibold text-ink">{results.length}</strong> of {total} trees
              match
            </>
          ) : (
            <>
              Showing all <strong className="font-semibold text-ink">{total}</strong> trees
            </>
          )}
        </p>
        {results.length > 0 ? (
          <div className="overflow-hidden rounded-card border border-line">
            <div
              aria-hidden="true"
              className={`hidden gap-6 border-b border-line bg-cloud px-6 py-3 text-[0.8125rem] font-medium text-ink-muted lg:grid ${COLUMNS}`}
            >
              <span>Tree</span>
              <span>Condition</span>
              <span>Project</span>
              <span>Place</span>
              <span>Planted</span>
              <span>Last visit</span>
            </div>
            <ul className="divide-y divide-line">
              {results.map((tree) => (
                <li key={tree.id}>
                  <TreeRow tree={tree} rings={rings[tree.publicId] ?? []} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-card bg-cloud px-6 py-20 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-ink-muted shadow-soft">
              <SearchX aria-hidden="true" className="size-5" />
            </span>
            <p className="mt-5 font-display text-display-sm font-semibold text-ink">
              No trees match
            </p>
            <p className="mx-auto mt-2 max-w-md text-ink-soft">
              Check the tree ID on the tag, try a shorter search or remove a filter. The counts in
              each menu show how many trees an option would leave.
            </p>
            <Link href="/trees" scroll={false} className={buttonVariants({ className: "mt-7" })}>
              Clear filters
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

/**
 * One register entry. On wide screens the cells line up under the column
 * headings; on phones they stack. Each cell carries its own label for screen
 * readers, so the visual headings can stay hidden from them. The species name
 * is the link, stretched over the whole row.
 */
function TreeRow({ tree, rings }: { tree: TreeListItem; rings: VisitRing[] }) {
  const lastVisit = tree.lastObservedOn
    ? `${formatCalendarDate(tree.lastObservedOn)}, ${tree.visitCount} ${tree.visitCount === 1 ? "visit" : "visits"}`
    : "No visits yet";
  return (
    <article
      className={`group relative grid grid-cols-1 gap-x-6 gap-y-2 px-5 py-4 transition-colors hover:bg-cloud has-[a:focus-visible]:bg-cloud has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-2 has-[a:focus-visible]:outline-canopy-600 sm:px-6 lg:items-center ${COLUMNS}`}
    >
      <div className="flex min-w-0 items-start gap-4">
        <VisitRings
          rings={rings}
          seed={ringSeed(tree.publicId)}
          surface="light"
          animate={false}
          label={`${rings.length} ${rings.length === 1 ? "visit" : "visits"} recorded`}
          className="mt-1 size-11 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[0.8125rem] text-ink-muted">{tree.publicId}</span>
            <span className="lg:hidden">
              <TreeStatusBadge status={tree.status} size="sm" />
            </span>
          </div>
          <h3 className="mt-0.5 font-display text-[1.25rem] leading-tight font-medium text-ink italic">
            <Link
              href={treeHref(tree.publicId)}
              className="after:absolute after:inset-0 focus-visible:outline-none"
            >
              {tree.species}
            </Link>
          </h3>
          {tree.commonName && <p className="text-[0.875rem] text-ink-soft">{tree.commonName}</p>}
        </div>
      </div>
      <div className="hidden lg:block">
        <span className="sr-only">Condition: </span>
        <TreeStatusBadge status={tree.status} size="sm" />
      </div>
      <p className="min-w-0 text-[0.875rem] text-ink-soft">
        <span className="text-ink-muted lg:sr-only">Project </span>
        {tree.project?.name ?? "Not part of a project"}
      </p>
      <p className="min-w-0 text-[0.875rem] text-ink-soft">
        <span className="text-ink-muted lg:sr-only">Place </span>
        {tree.locality}, {tree.region}
      </p>
      <p className="text-[0.875rem] text-ink-soft">
        <span className="text-ink-muted lg:sr-only">Planted </span>
        {formatCalendarDate(tree.plantedOn)}
      </p>
      <p className="text-[0.875rem] text-ink-soft">
        <span className="text-ink-muted lg:sr-only">Last visit </span>
        {lastVisit}
      </p>
    </article>
  );
}
