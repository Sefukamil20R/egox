import { ArrowRight, ArrowUpRight, ChevronRight, Download, Printer } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { RevealWords } from "@/components/motion/reveal-words";
import { InView } from "@/components/motion/in-view";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { ProjectLocator } from "@/components/geo/project-locator";
import { projectHref } from "@/components/projects/links";
import { ConditionTimeline } from "@/components/trees/condition-timeline";
import { treeHref } from "@/components/trees/links";
import { TreeQrTag } from "@/components/trees/tree-qr-tag";
import { VisitRings } from "@/components/trees/visit-rings";
import { CategoryLabel } from "@/components/ui/category-label";
import { Coordinates } from "@/components/ui/provenance";
import {
  ProjectStatusBadge,
  StatusDot,
  TREE_STATUS_TONE,
  TreeStatusBadge,
} from "@/components/ui/status-badge";
import { formatCalendarDate, todayCalendarDate } from "@/domain/calendar-date";
import { normalizeTreePublicId } from "@/domain/identifiers";
import { TREE_STATUS_INFO } from "@/domain/tree";
import { describeEditedFields } from "@/domain/admin";
import { treeRecordHistory } from "@/domain/record-history";
import { ageLabel, historyEntries } from "@/domain/tree-history";
import { ringSeed, visitRings } from "@/domain/visit-rings";
import { getDb } from "@/server/db";
import { treeQr } from "@/server/qr";
import { listRecordEdits, listStatusChanges } from "@/server/repositories/status-changes";
import { getTreeProfile, listTreesForProject } from "@/server/repositories/trees";
import { buttonVariants } from "@/components/ui/button";

/** One lookup per request, shared by generateMetadata and the page. */
const findTree = cache(async (publicId: string) => {
  if (normalizeTreePublicId(publicId) !== publicId) return null;
  return getTreeProfile(await getDb(), publicId);
});

export async function generateMetadata({
  params,
}: PageProps<"/trees/[publicId]">): Promise<Metadata> {
  const tree = await findTree((await params).publicId);
  if (!tree) return { title: "Tree not found" };
  const description = `Tree ${tree.publicId}: ${tree.species}, planted ${formatCalendarDate(tree.plantedOn)} at ${tree.locality}, ${tree.region}, with its monitoring history visit by visit.`;
  return {
    title: `${tree.species} · ${tree.publicId}`,
    description,
    alternates: { canonical: `/trees/${tree.publicId}` },
    openGraph: { title: `${tree.species} · ${tree.publicId} · E-GOX`, description },
  };
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

const downloadClasses = buttonVariants({ variant: "outline" });

export default async function TreePage({ params }: PageProps<"/trees/[publicId]">) {
  const { publicId } = await params;
  // An ID typed by hand ("egx-t-w4nz2a") lands on the canonical address.
  const canonical = normalizeTreePublicId(safeDecode(publicId));
  if (canonical && canonical !== publicId) permanentRedirect(treeHref(canonical));

  const tree = await findTree(publicId);
  if (!tree) notFound();

  const today = todayCalendarDate();
  const qr = treeQr(tree.publicId);
  const entries = historyEntries(tree.events);
  const latest = entries[0];
  const db = await getDb();
  const record = { type: "tree" as const, id: tree.id };
  const [siblingRows, changes, edits] = await Promise.all([
    tree.projectId ? listTreesForProject(db, tree.projectId) : Promise.resolve([]),
    listStatusChanges(db, record),
    listRecordEdits(db, record),
  ]);
  const siblings = siblingRows.filter((other) => other.id !== tree.id);
  // Registration, manual corrections and edits; visits are listed above.
  const recordChanges = treeRecordHistory([], changes, edits);

  const rings = visitRings(tree.plantedOn, tree.events);
  const ringCaptions = Object.fromEntries(
    rings.map((ring) => [
      ring.id,
      `${formatCalendarDate(ring.date)} · ${TREE_STATUS_INFO[ring.condition].label}`,
    ]),
  );
  const conditionsSeen = [...new Set(rings.map((ring) => ring.condition))];
  const locator = (
    <figure>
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
  );

  const facts = [
    { term: "Planted", value: formatCalendarDate(tree.plantedOn) },
    { term: "Age", value: ageLabel(tree.plantedOn, today) },
    { term: "Visits", value: String(entries.length) },
    { term: "Last visit", value: latest ? formatCalendarDate(latest.observedOn) : "None yet" },
  ];

  const details = [
    { term: "Tree ID", value: <span className="font-mono">{tree.publicId}</span> },
    { term: "Species", value: <em>{tree.species}</em> },
    ...(tree.commonName ? [{ term: "Common name", value: tree.commonName }] : []),
    { term: "Planted", value: formatCalendarDate(tree.plantedOn) },
    { term: "Planted by", value: tree.contributorName },
    { term: "Place", value: tree.locality },
    { term: "Region", value: tree.region },
    { term: "Coordinates", value: <Coordinates value={tree} /> },
  ];

  return (
    <>
      <header className="on-dark relative overflow-hidden canopy-backdrop text-white">
        <div className="page-container grid grid-cols-1 gap-10 pt-8 pb-12 md:pt-10 md:pb-16 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:col-span-7">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-sm text-mint">
                <li>
                  <Link href="/trees" className="transition-colors hover:text-white">
                    Trees
                  </Link>
                </li>
                {tree.project && (
                  <>
                    <li aria-hidden="true">
                      <ChevronRight className="size-3.5" />
                    </li>
                    <li>
                      <Link
                        href={projectHref(tree.project.slug)}
                        className="transition-colors hover:text-white"
                      >
                        {tree.project.name}
                      </Link>
                    </li>
                  </>
                )}
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="font-mono text-white/90">
                  {tree.publicId}
                </li>
              </ol>
            </nav>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <TreeStatusBadge status={tree.status} surface="dark" />
            </div>
            <h1 className="mt-5 font-display text-display-xl font-medium italic">{tree.species}</h1>
            <p className="mt-4 max-w-2xl text-lede text-mint">
              {tree.commonName ? `${tree.commonName}, planted ` : "Planted "}
              {formatCalendarDate(tree.plantedOn)} by {tree.contributorName} at {tree.locality},{" "}
              {tree.region}.
            </p>
            <p className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-white/[0.06] px-4 py-2 text-[0.9375rem] text-white">
              <StatusDot tone={TREE_STATUS_TONE[tree.status]} surface="dark" />
              {TREE_STATUS_INFO[tree.status].description}
            </p>
          </div>
          <div className="lg:col-span-5 lg:mt-6">
            {rings.length > 0 ? (
              <figure className="mx-auto max-w-[22rem]">
                <VisitRings
                  rings={rings}
                  seed={ringSeed(tree.publicId)}
                  captions={ringCaptions}
                  interactive
                  delay={0.25}
                  label={`Visit rings: ${rings.length} ${rings.length === 1 ? "visit" : "visits"} from ${formatCalendarDate(rings[0]!.date)} to ${formatCalendarDate(rings.at(-1)!.date)}, one ring per visit, outermost is the latest`}
                />
                <figcaption className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[0.8125rem] text-mint-muted">
                  <span className="w-full text-center text-mint">
                    One ring per visit, from planting day at the centre to the latest outside.
                  </span>
                  {conditionsSeen.map((condition) => (
                    <span key={condition} className="inline-flex items-center gap-1.5">
                      <StatusDot tone={TREE_STATUS_TONE[condition]} surface="dark" />
                      {TREE_STATUS_INFO[condition].label}
                    </span>
                  ))}
                </figcaption>
              </figure>
            ) : (
              locator
            )}
          </div>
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
        <div className="min-w-0 space-y-16 lg:col-span-7 xl:col-span-8">
          <section aria-labelledby="condition-heading">
            <h2
              id="condition-heading"
              className="font-display text-display-md font-semibold text-ink"
            >
              <RevealWords text="Condition over time" />
            </h2>
            <ConditionTimeline
              plantedOn={tree.plantedOn}
              events={tree.events}
              today={today}
              className="mt-6"
            />
          </section>

          <section aria-labelledby="visits-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="visits-heading" className="font-display text-display-md font-semibold">
                <RevealWords text="Visit by visit" />
              </h2>
              {entries.length > 1 && <p className="text-sm text-ink-muted">Newest first</p>}
            </div>
            {entries.length > 0 ? (
              <InView
                as="ol"
                className="reveal-stagger mt-8 ml-1.5 border-l border-line-strong pl-7"
              >
                {entries.map((entry, index) => {
                  const year = entry.observedOn.slice(0, 4);
                  const firstOfYear = year !== entries[index - 1]?.observedOn.slice(0, 4);
                  return (
                    <li key={entry.id} className="pb-9 last:pb-0">
                      {firstOfYear && (
                        <p
                          className={
                            index === 0
                              ? "mb-4 font-display text-lg font-semibold text-ink"
                              : "mb-5 border-t border-line pt-6 font-display text-lg font-semibold text-ink"
                          }
                        >
                          {year}
                        </p>
                      )}
                      <div className="relative">
                        <span aria-hidden="true" className="absolute top-1.5 -left-[2.15rem]">
                          <StatusDot
                            tone={TREE_STATUS_TONE[entry.condition]}
                            className={
                              index === 0
                                ? "size-3 ring-4 ring-white"
                                : "size-3 opacity-60 ring-4 ring-white"
                            }
                          />
                        </span>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                          <time
                            dateTime={entry.observedOn}
                            className="font-mono text-[0.8125rem] font-medium text-ink"
                          >
                            {formatCalendarDate(entry.observedOn)}
                          </time>
                          <TreeStatusBadge status={entry.condition} size="sm" />
                          {entry.changedFrom && (
                            <span className="text-xs text-ink-muted">
                              was {TREE_STATUS_INFO[entry.changedFrom].label.toLowerCase()}
                            </span>
                          )}
                          {index === 0 && (
                            <span className="rounded-full bg-lime/30 px-2 py-0.5 text-xs font-medium text-canopy-800">
                              Latest
                            </span>
                          )}
                        </div>
                        <p className="mt-2.5 max-w-prose text-[1.0625rem] leading-relaxed text-ink">
                          {entry.note}
                        </p>
                        <p className="mt-1 text-[0.8125rem] text-ink-muted">
                          {entry.observedOn === tree.plantedOn
                            ? "Planting day"
                            : `${ageLabel(tree.plantedOn, entry.observedOn)} after planting`}
                          <span aria-hidden="true"> · </span>
                          Recorded by {entry.recordedBy}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </InView>
            ) : (
              <p className="mt-6 rounded-2xl bg-cloud px-5 py-6 text-[0.9375rem] text-ink-soft">
                No monitoring visits have been recorded yet. The first check-up will appear here
                with its date and what was observed.
              </p>
            )}
          </section>

          {recordChanges.length > 0 ? (
            <section aria-labelledby="record-heading">
              <h2 id="record-heading" className="font-display text-display-sm font-semibold">
                Record changes
              </h2>
              <p className="mt-2 max-w-prose text-[0.9375rem] text-ink-soft">
                When this record was registered, corrected or edited, newest first.
              </p>
              <ol className="mt-6 divide-y divide-line rounded-2xl border border-line">
                {recordChanges.map((entry, index) => (
                  <li key={`${entry.kind}-${index}`} className="px-5 py-4">
                    <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                      <span className="font-semibold text-ink">
                        {entry.kind === "registered"
                          ? "Registered"
                          : entry.kind === "correction"
                            ? "Status corrected"
                            : "Details edited"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={entry.date} className="font-mono">
                        {formatCalendarDate(entry.date)}
                      </time>
                    </p>
                    <p className="mt-1.5 text-[0.9375rem] text-ink">
                      {entry.kind === "registered"
                        ? `Registered as ${TREE_STATUS_INFO[entry.status].label.toLowerCase()}.`
                        : entry.kind === "correction"
                          ? `${entry.from ? `${TREE_STATUS_INFO[entry.from].label} → ` : ""}${TREE_STATUS_INFO[entry.to].label}${entry.note ? `: ${entry.note}` : ""}`
                          : entry.kind === "edit"
                            ? `Updated ${describeEditedFields(entry.fields)}.`
                            : null}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <aside aria-label="Tree tag and details" className="space-y-4 lg:col-span-5 xl:col-span-4">
          {rings.length > 0 && (
            <section
              aria-labelledby="place-heading"
              className="on-dark rounded-card bg-canopy-950 p-4 text-white"
            >
              <h2 id="place-heading" className="mb-3 px-1 text-sm font-semibold text-white">
                Where it grows
              </h2>
              {locator}
            </section>
          )}
          <section
            aria-labelledby="tag-heading"
            className="flex flex-col items-center rounded-card bg-cloud p-6 text-center"
          >
            <TreeQrTag qr={qr} publicId={tree.publicId} species={tree.species} size="sm" />
            <h2 id="tag-heading" className="mt-5 font-display text-xl font-semibold text-ink">
              This tree&rsquo;s tag
            </h2>
            {qr ? (
              <>
                <p className="mt-1.5 max-w-xs text-[0.9375rem] text-ink-soft">
                  Point a phone camera at the code to open this page. No app needed.
                </p>
                <p className="mt-3 font-mono text-xs break-all text-ink-muted">{qr.url}</p>
                <div className="mt-5 grid w-full grid-cols-2 gap-2">
                  <a
                    href={`/trees/${tree.publicId}/qr?format=png`}
                    download={`egox-tree-${tree.publicId}.png`}
                    className={downloadClasses}
                  >
                    <Download aria-hidden="true" className="size-4" />
                    PNG
                    <span className="sr-only"> QR code for {tree.publicId}</span>
                  </a>
                  <a
                    href={`/trees/${tree.publicId}/qr?format=svg`}
                    download={`egox-tree-${tree.publicId}.svg`}
                    className={downloadClasses}
                  >
                    <Download aria-hidden="true" className="size-4" />
                    SVG
                    <span className="sr-only"> QR code for {tree.publicId}</span>
                  </a>
                  <Link
                    href={`/trees/${tree.publicId}/tag` as Route}
                    className={buttonVariants({ className: "col-span-2" })}
                  >
                    <Printer aria-hidden="true" className="size-4" />
                    Open the printable tag
                  </Link>
                </div>
              </>
            ) : (
              <p className="mt-1.5 max-w-xs text-[0.9375rem] text-ink-soft">
                The QR code cannot be shown right now. The tree ID still finds this page from the
                tree directory search.
              </p>
            )}
          </section>

          <section
            aria-labelledby="details-heading"
            className="rounded-card border border-line p-6"
          >
            <h2 id="details-heading" className="font-semibold text-ink">
              Registry record
            </h2>
            <dl className="mt-3 divide-y divide-line">
              {details.map(({ term, value }) => (
                <div key={term} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="shrink-0 text-sm text-ink-muted">{term}</dt>
                  <dd className="text-right text-[0.9375rem] font-medium text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {tree.project ? (
            <Link
              href={projectHref(tree.project.slug)}
              className="group block rounded-card bg-canopy-900 p-6 text-white transition-colors hover:bg-canopy-800"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="kicker text-mint">Part of the project</span>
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
        </aside>
      </div>

      {tree.project && siblings.length > 0 && (
        <section aria-labelledby="siblings-heading" className="bg-cloud">
          <div className="page-container py-16 md:py-20">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 id="siblings-heading" className="font-display text-display-md font-semibold">
                  More trees in {tree.project.name}
                </h2>
              </div>
              <Link
                href={`/trees?project=${tree.project.slug}` as Route}
                className="group inline-flex items-center gap-1.5 text-sm font-semibold text-canopy-600 hover:text-canopy-900"
              >
                All trees in this project
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>
            <InView
              as="ul"
              className="reveal-stagger mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {siblings.map((other) => (
                <li key={other.id}>
                  <Link
                    href={treeHref(other.publicId)}
                    className="group flex h-full items-center justify-between gap-4 rounded-2xl border border-transparent bg-white p-5 shadow-soft transition-[translate,box-shadow,border-color] duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-0.5 hover:border-canopy-600/20 hover:shadow-float motion-reduce:hover:translate-y-0"
                  >
                    <span className="min-w-0">
                      <span className="block font-mono text-xs text-ink-muted">
                        {other.publicId}
                      </span>
                      <span className="mt-1 block truncate font-display text-lg font-medium text-ink italic">
                        {other.species}
                      </span>
                      <span className="mt-1 block text-[0.8125rem] text-ink-soft">
                        Planted {formatCalendarDate(other.plantedOn)} · {other.visitCount}{" "}
                        {other.visitCount === 1 ? "visit" : "visits"}
                      </span>
                    </span>
                    <TreeStatusBadge status={other.status} size="sm" />
                  </Link>
                </li>
              ))}
            </InView>
          </div>
        </section>
      )}
    </>
  );
}
