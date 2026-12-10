import { ArrowUpRight, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProjectLocator } from "@/components/geo/project-locator";
import { projectHref } from "@/components/projects/links";
import { TreeQrTag } from "@/components/trees/tree-qr-tag";
import { CategoryLabel } from "@/components/ui/category-label";
import { Coordinates } from "@/components/ui/provenance";
import {
  ProjectStatusBadge,
  StatusDot,
  TREE_STATUS_TONE,
  TreeStatusBadge,
} from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import { isTreePublicId } from "@/domain/identifiers";
import { TREE_STATUS_INFO } from "@/domain/tree";
import { getDb } from "@/server/db";
import { treeQr } from "@/server/qr";
import { getTreeProfile } from "@/server/repositories/trees";

/** One lookup per request, shared by generateMetadata and the page. */
const findTree = cache(async (publicId: string) => {
  if (!isTreePublicId(publicId)) return null;
  return getTreeProfile(await getDb(), publicId);
});

export async function generateMetadata({
  params,
}: PageProps<"/trees/[publicId]">): Promise<Metadata> {
  const tree = await findTree((await params).publicId);
  if (!tree) return { title: "Tree not found" };
  return {
    title: `${tree.species} · ${tree.publicId}`,
    description: `Tree ${tree.publicId}: ${tree.species}, planted ${formatCalendarDate(tree.plantedOn)} in ${tree.locality}, ${tree.region}. Its monitoring history, visit by visit.`,
  };
}

export default async function TreePage({ params }: PageProps<"/trees/[publicId]">) {
  const tree = await findTree((await params).publicId);
  if (!tree) notFound();

  const qr = treeQr(tree.publicId);
  const visits = [...tree.events].reverse();
  const latest = visits[0];

  const facts = [
    { term: "Planted", value: formatCalendarDate(tree.plantedOn) },
    { term: "Region", value: tree.region },
    { term: "Planted by", value: tree.contributorName },
    {
      term: "Last visit",
      value: latest ? formatCalendarDate(latest.observedOn) : "None yet",
    },
  ];

  return (
    <>
      <header className="on-dark relative overflow-hidden canopy-backdrop text-white">
        <div className="page-container grid grid-cols-1 gap-10 pt-8 pb-12 md:pt-10 md:pb-16 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="animate-rise lg:col-span-7">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-sm text-mint">
                <li>
                  <Link href="/trees" className="transition-colors hover:text-white">
                    Trees
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="font-mono text-white/90">
                  {tree.publicId}
                </li>
              </ol>
            </nav>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-white/15 px-3 py-1 font-mono text-[0.8125rem] text-mint">
                {tree.publicId}
              </span>
              <TreeStatusBadge status={tree.status} surface="dark" />
            </div>
            <h1 className="mt-5 font-display text-display-xl font-medium italic">{tree.species}</h1>
            <p className="mt-4 text-lede text-mint">
              {tree.commonName ? `${tree.commonName}, planted ` : "Planted "}
              {formatCalendarDate(tree.plantedOn)} at {tree.locality}.
            </p>
            <p className="mt-6 max-w-xl text-[0.9375rem] text-mint-muted">
              {TREE_STATUS_INFO[tree.status].description}
            </p>
          </div>
          <figure className="animate-rise [animation-delay:120ms] lg:col-span-5">
            <div className="overflow-hidden rounded-card border border-white/[0.08]">
              <ProjectLocator
                location={tree}
                status={tree.project?.status ?? "in_progress"}
                zoom={4}
                labelSize={0.55}
                className="aspect-[4/3]"
              />
            </div>
            <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-mint">
              <span>
                {tree.locality}, {tree.region}
              </span>
              <Coordinates value={tree} className="shrink-0 text-mint-muted" />
            </figcaption>
          </figure>
        </div>
        <div className="border-t border-white/[0.08]">
          <dl className="page-container grid grid-cols-2 gap-px md:grid-cols-4">
            {facts.map(({ term, value }) => (
              <div key={term} className="py-5 md:py-6">
                <dt className="kicker text-mint-muted">{term}</dt>
                <dd className="mt-1.5 font-display text-lg font-medium text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="page-container grid grid-cols-1 gap-14 py-14 md:py-20 lg:grid-cols-12 lg:gap-12">
        <section aria-labelledby="monitoring-heading" className="min-w-0 lg:col-span-7">
          <p className="eyebrow text-lime-ink">Monitoring</p>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="monitoring-heading" className="font-display text-display-md font-semibold">
              Visit by visit
            </h2>
            <p className="text-sm text-ink-muted">
              {visits.length} {visits.length === 1 ? "visit" : "visits"} since planting
            </p>
          </div>
          {visits.length > 0 ? (
            <ol className="mt-8 ml-1.5 border-l border-line-strong pl-7">
              {visits.map((event, index) => (
                <li key={event.id} className="relative pb-8 last:pb-0">
                  <span aria-hidden="true" className="absolute top-1.5 -left-[2.15rem]">
                    <StatusDot
                      tone={TREE_STATUS_TONE[event.condition]}
                      className={
                        index === 0
                          ? "size-3 ring-4 ring-white"
                          : "size-3 opacity-60 ring-4 ring-white"
                      }
                    />
                  </span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <time dateTime={event.observedOn} className="font-mono text-xs text-ink-muted">
                      {formatCalendarDate(event.observedOn)}
                    </time>
                    <TreeStatusBadge status={event.condition} size="sm" />
                  </div>
                  <p className="mt-2 max-w-prose text-[1.0625rem] leading-relaxed text-ink">
                    {event.note}
                  </p>
                  <p className="mt-1 text-[0.8125rem] text-ink-muted">
                    Recorded by {event.recordedBy}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-6 rounded-2xl bg-cloud px-5 py-6 text-[0.9375rem] text-ink-soft">
              No monitoring visits have been recorded yet. The first check-up will appear here with
              its date.
            </p>
          )}
        </section>

        <aside
          aria-label="Tree tag and project"
          className="lg:col-span-5 xl:col-span-4 xl:col-start-9"
        >
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="flex flex-col items-center gap-5 rounded-card bg-cloud p-6 text-center sm:flex-row sm:text-left lg:flex-col lg:text-center">
              <TreeQrTag qr={qr} publicId={tree.publicId} size="sm" />
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  This tree&rsquo;s tag
                </h2>
                <p className="mt-1.5 text-[0.9375rem] text-ink-soft">
                  The QR code on its tag opens this page. Point a phone camera at it, no app needed.
                </p>
                {qr && <p className="mt-3 font-mono text-xs break-all text-ink-muted">{qr.url}</p>}
              </div>
            </div>

            {tree.project ? (
              <Link
                href={projectHref(tree.project.slug)}
                className="group block rounded-card bg-canopy-900 p-6 text-white transition-colors hover:bg-canopy-800"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="kicker text-mint">Part of</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="size-4 text-lime transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </span>
                <span className="mt-2 block font-display text-xl leading-tight font-semibold">
                  {tree.project.name}
                </span>
                <span className="mt-4 flex flex-wrap items-center gap-3">
                  <ProjectStatusBadge status={tree.project.status} size="sm" surface="dark" />
                  <CategoryLabel category={tree.project.category} className="text-mint" />
                </span>
              </Link>
            ) : (
              <p className="rounded-card border border-line p-6 text-[0.9375rem] text-ink-soft">
                This tree is not part of a project.
              </p>
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
