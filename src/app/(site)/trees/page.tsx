import { ArrowUpRight, SearchX } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { InView } from "@/components/motion/in-view";
import { treeHref } from "@/components/trees/links";
import { TreeFilters } from "@/components/trees/tree-filters";
import {
  StatusDot,
  TREE_STATUS_COLOR,
  TREE_STATUS_TONE,
  TreeStatusBadge,
} from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import type { TreeListItem } from "@/domain/records";
import type { VisitRing } from "@/domain/visit-rings";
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p role="status" className="text-sm text-ink-muted">
            {filtered ? (
              <>
                <strong className="font-semibold text-ink">{results.length}</strong> of {total}{" "}
                trees match
              </>
            ) : (
              <>
                Showing all <strong className="font-semibold text-ink">{total}</strong> trees
              </>
            )}
          </p>
          <p className="flex items-center gap-2 text-[0.8125rem] text-ink-muted">
            <span aria-hidden="true" className="flex items-center">
              <span className="size-2 rounded-full bg-status-done" />
              <span className="h-px w-2 bg-line-strong" />
              <span className="size-2.5 rounded-full bg-status-active" />
            </span>
            Each dot is a dated visit, coloured by the condition seen; the larger one is the latest.
          </p>
        </div>
        {results.length > 0 ? (
          <InView as="ul" className="reveal-stagger grid grid-cols-1 gap-4 lg:grid-cols-2">
            {results.map((tree, index) => (
              <li key={tree.id} className="flex">
                <TreeCard tree={tree} rings={rings[tree.publicId] ?? []} order={index} />
              </li>
            ))}
          </InView>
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
 * One tree in the register: its visit rings on the canopy, then what it is,
 * where it grows and when it was last seen. The species name is the link,
 * stretched over the whole card.
 */
function TreeCard({
  tree,
  rings,
  order,
}: {
  tree: TreeListItem;
  rings: VisitRing[];
  order: number;
}) {
  const visits = `${tree.visitCount} ${tree.visitCount === 1 ? "visit" : "visits"}`;
  return (
    <article className="group relative flex w-full gap-4 rounded-card border border-line bg-white p-4 transition-[translate,box-shadow,border-color] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:border-canopy-600/25 hover:shadow-float has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-canopy-600 motion-reduce:hover:translate-y-0 sm:gap-6 sm:p-5">
      <div
        role="img"
        aria-label={`${visits}: ${rings.map((ring) => TREE_STATUS_INFO[ring.condition].label.toLowerCase()).join(", ") || "none yet"}`}
        className="flex w-24 shrink-0 flex-col items-center justify-center self-start rounded-2xl bg-cloud px-2 py-4 text-center transition-colors duration-300 group-hover:bg-lime/20 sm:w-32 sm:py-5"
      >
        <span className="font-display text-4xl leading-none font-semibold text-ink tabular-nums sm:text-5xl">
          {tree.visitCount}
        </span>
        <span className="mt-1.5 text-xs font-medium text-ink-muted">
          {tree.visitCount === 1 ? "visit" : "visits"}
        </span>
        {rings.length > 0 && (
          <span className="mt-3 flex items-center">
            {rings.map((ring, index) => (
              <span key={ring.id} className="flex items-center">
                {index > 0 && <span className="h-px w-1.5 bg-line-strong sm:w-2" />}
                <span
                  className={cn(
                    "block rounded-full motion-safe:animate-[plant_0.5s_cubic-bezier(0.2,0.9,0.3,1.2)_both]",
                    index === rings.length - 1 ? "size-3 ring-2 ring-white" : "size-2",
                  )}
                  style={{
                    backgroundColor: TREE_STATUS_COLOR[ring.condition],
                    animationDelay: `${0.2 + Math.min(order, 8) * 0.05 + index * 0.06}s`,
                  }}
                />
              </span>
            ))}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[0.8125rem] text-ink-muted">{tree.publicId}</span>
          <TreeStatusBadge status={tree.status} size="sm" />
        </div>
        <h3 className="mt-1.5 font-display text-[1.375rem] leading-tight font-medium text-ink italic transition-colors duration-300 group-hover:text-canopy-700">
          <Link
            href={treeHref(tree.publicId)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {tree.species}
          </Link>
        </h3>
        {tree.commonName && <p className="text-[0.9375rem] text-ink-soft">{tree.commonName}</p>}
        <p className="mt-3 text-[0.875rem] text-ink-soft">
          Planted {formatCalendarDate(tree.plantedOn)} · {visits}
          {tree.lastObservedOn && <>, last {formatCalendarDate(tree.lastObservedOn)}</>}
        </p>
        <p className="mt-1 text-[0.875rem] text-ink-muted">
          {tree.project?.name ?? "Not part of a project"} · {tree.locality}, {tree.region}
        </p>
      </div>
      <ArrowUpRight
        aria-hidden="true"
        className="absolute right-4 bottom-4 size-4 text-ink-muted transition-[translate,color] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-canopy-700"
      />
    </article>
  );
}
