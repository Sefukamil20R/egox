import { QrCode } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { ProjectLocator } from "@/components/geo/project-locator";
import { treeHref } from "@/components/trees/links";
import { TreeStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import type { TreeListItem } from "@/domain/records";
import { TREE_STATUS_INFO, TREE_STATUSES, type TreeStatus } from "@/domain/tree";
import { cn } from "@/lib/utils";
import { getDb } from "@/server/db";
import { listTrees } from "@/server/repositories/trees";

export const metadata: Metadata = {
  title: "Trees",
  description:
    "Every tree with its own public ID and QR tag: species, planting date, place and its monitoring history.",
};

function parseStatus(raw: string | string[] | undefined): TreeStatus | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return (TREE_STATUSES as readonly string[]).includes(value ?? "") ? (value as TreeStatus) : null;
}

export default async function TreesPage({ searchParams }: PageProps<"/trees">) {
  const status = parseStatus((await searchParams).status);
  const all = await listTrees(await getDb());
  const shown = status ? all.filter((tree) => tree.status === status) : all;
  const species = new Set(all.map((tree) => tree.species)).size;
  const counts = Object.fromEntries(
    TREE_STATUSES.map((key) => [key, all.filter((tree) => tree.status === key).length]),
  ) as Record<TreeStatus, number>;

  return (
    <>
      <header className="page-container pt-10 md:pt-14">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h1 className="font-display text-display-xl font-semibold text-ink">Trees</h1>
            <p className="mt-3 max-w-xl text-lede text-ink-soft">
              Every tree has a permanent ID and a QR tag. Open one to see where it grows and how it
              has done at every visit.
            </p>
          </div>
          <div className="flex items-center gap-4 rounded-card bg-cloud p-5 lg:col-span-5 lg:mt-2">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-canopy-600 shadow-soft">
              <QrCode aria-hidden="true" className="size-5" />
            </span>
            <p className="text-[0.9375rem] text-ink-soft">
              <strong className="font-semibold text-ink">
                {all.length} trees · {species} species
              </strong>
              <br />
              Scanning a tag in the field opens the same profile as these links.
            </p>
          </div>
        </div>
      </header>

      <div className="sticky top-[4.5rem] z-30 mt-8 border-b border-line bg-white/90 backdrop-blur-xl">
        <nav aria-label="Filter trees by status" className="page-container py-3">
          <ul className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
            <FilterChip href="/trees" active={!status} count={all.length}>
              All trees
            </FilterChip>
            {TREE_STATUSES.filter((key) => counts[key] > 0 || key === status).map((key) => (
              <FilterChip
                key={key}
                href={`/trees?status=${key}` as Route}
                active={status === key}
                count={counts[key]}
              >
                {TREE_STATUS_INFO[key].label}
              </FilterChip>
            ))}
          </ul>
        </nav>
      </div>

      <section aria-labelledby="trees-results" className="page-container pt-6 pb-24">
        <h2 id="trees-results" className="sr-only">
          Results
        </h2>
        <p role="status" className="mb-4 text-sm text-ink-muted">
          {status ? (
            <>
              <strong className="font-semibold text-ink">{shown.length}</strong>{" "}
              {TREE_STATUS_INFO[status].label.toLowerCase()} of {all.length} trees
            </>
          ) : (
            <>
              Showing all <strong className="font-semibold text-ink">{all.length}</strong> trees
            </>
          )}
        </p>
        {shown.length > 0 ? (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((tree) => (
              <li key={tree.id} className="flex">
                <TreeCard tree={tree} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center rounded-card bg-cloud px-6 py-20 text-center">
            <p className="font-display text-display-sm font-semibold text-ink">
              No trees with this status
            </p>
            <Link
              href="/trees"
              className="mt-6 inline-flex h-11 items-center rounded-full bg-canopy-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-canopy-700"
            >
              Show all trees
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

function FilterChip({
  href,
  active,
  count,
  children,
}: {
  href: Route;
  active: boolean;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <li className="shrink-0">
      <Link
        href={href}
        scroll={false}
        aria-current={active ? "page" : undefined}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors duration-200",
          active
            ? "border-canopy-900 bg-canopy-900 text-white"
            : "border-line bg-white text-ink-soft hover:border-line-strong hover:text-ink",
        )}
      >
        {children}
        <span className={cn("font-mono text-xs", active ? "text-mint" : "text-ink-muted")}>
          {count}
        </span>
      </Link>
    </li>
  );
}

function TreeCard({ tree }: { tree: TreeListItem }) {
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-card border border-line bg-white transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:shadow-float has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-canopy-600 motion-reduce:hover:translate-y-0">
      <div className="relative overflow-hidden">
        <ProjectLocator
          location={tree}
          status={tree.project?.status ?? "in_progress"}
          caption={`${tree.locality}, ${tree.region}`}
          zoom={4}
          className="aspect-[16/9] transition-transform duration-500 ease-[var(--ease-out-soft)] group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
        />
        <div className="absolute top-3.5 left-3.5">
          <TreeStatusBadge status={tree.status} size="sm" surface="dark" />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="font-mono text-[0.8125rem] text-ink-muted">{tree.publicId}</span>
        <h3 className="mt-2 font-display text-[1.5rem] leading-[1.1] font-medium tracking-tight text-ink italic">
          <Link
            href={treeHref(tree.publicId)}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {tree.species}
          </Link>
        </h3>
        {tree.commonName && (
          <p className="mt-1 text-[0.9375rem] text-ink-soft">{tree.commonName}</p>
        )}
        <div aria-hidden="true" className="min-h-5 flex-1" />
        <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5 border-t border-line pt-4 text-[0.8125rem]">
          <dt className="text-ink-muted">Project</dt>
          <dd className="truncate text-ink-soft">{tree.project?.name ?? "None"}</dd>
          <dt className="text-ink-muted">Planted</dt>
          <dd className="text-ink-soft">{formatCalendarDate(tree.plantedOn)}</dd>
          <dt className="text-ink-muted">Last visit</dt>
          <dd className="text-ink-soft">
            {tree.lastObservedOn
              ? `${formatCalendarDate(tree.lastObservedOn)} · ${tree.visitCount} ${tree.visitCount === 1 ? "visit" : "visits"}`
              : "No visits yet"}
          </dd>
        </dl>
      </div>
    </article>
  );
}
