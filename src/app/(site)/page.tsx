import {
  ArrowRight,
  Fingerprint,
  Layers,
  CalendarCheck,
  FolderTree,
  Map as MapIcon,
  MessageSquareText,
  QrCode,
  Route as RouteIcon,
  ScanLine,
  Search,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Route } from "next";
import Form from "next/form";
import Link from "next/link";
import { RevealWords } from "@/components/motion/reveal-words";
import { HeroAtlas } from "@/components/geo/hero-atlas";
import { InView } from "@/components/motion/in-view";
import { Parallax } from "@/components/motion/parallax";
import { RiseWord } from "@/components/motion/rise-word";
import { RollingNumber } from "@/components/motion/rolling-number";
import { ScrollThread } from "@/components/motion/scroll-thread";
import { ProjectCard } from "@/components/projects/project-card";
import { treeHref } from "@/components/trees/links";
import { TreeQrTag } from "@/components/trees/tree-qr-tag";
import { TreeRecordExcerpt } from "@/components/trees/tree-record-excerpt";
import { ArrowLink } from "@/components/ui/arrow-link";
import { CATEGORY_ICON } from "@/components/ui/category-label";
import {
  PROJECT_STATUS_COLOR,
  PROJECT_STATUS_TONE,
  ProjectStatusBadge,
  StatusDot,
  TreeStatusBadge,
} from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import { HOME_FEATURES } from "@/config/editorial";
import { MAP_VIEW_HREF } from "@/config/navigation";
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_INFO,
  PROJECT_STATUS_INFO,
  PROJECT_STATUSES,
  type ProjectStatus,
} from "@/domain/project";
import { historyEntries } from "@/domain/tree-history";
import { projectFiltersToQueryString } from "@/domain/project-filters";
import type { ProjectSummary } from "@/domain/records";
import { getDb } from "@/server/db";
import { listProjects } from "@/server/repositories/projects";
import { treeQr } from "@/server/qr";
import { getTreeProfile, listTrees } from "@/server/repositories/trees";
import { buttonVariants } from "@/components/ui/button";
import { inputVariants } from "@/components/ui/input";

const TREE_STEPS = [
  {
    icon: ScanLine,
    title: "Scan the tag",
    detail: "Each tree's QR tag opens its public profile. No app, no account.",
  },
  {
    icon: QrCode,
    title: "See where it grows",
    detail: "Species, planting date, project and place, together on one screen.",
  },
  {
    icon: RouteIcon,
    title: "Follow every check-up",
    detail: "Dated monitoring visits in order, setbacks included, never rewritten.",
  },
] as const;

export default async function HomePage() {
  const db = await getDb();
  const [projects, recordTree, trees] = await Promise.all([
    listProjects(db),
    getTreeProfile(db, HOME_FEATURES.recordTreePublicId),
    listTrees(db),
  ]);

  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  const featured = [HOME_FEATURES.leadProjectSlug, ...HOME_FEATURES.supportingProjectSlugs]
    .map((slug) => bySlug.get(slug))
    .filter((project): project is ProjectSummary => !!project);
  const recordQr = recordTree ? treeQr(recordTree.publicId) : null;
  const regionCount = new Set(projects.map((project) => project.region)).size;
  const latestVisit = recordTree ? historyEntries(recordTree.events)[0] : undefined;

  const stageCounts = Object.fromEntries(
    PROJECT_STATUSES.map((status) => [
      status,
      projects.filter((project) => project.status === status).length,
    ]),
  ) as Record<ProjectStatus, number>;

  // Counts of what the record holds, straight from the database. They describe
  // the register, not environmental outcomes.
  const visitTotal = trees.reduce((sum, tree) => sum + tree.visitCount, 0);
  const lastVisit = trees.reduce<string | null>(
    (latest, tree) =>
      tree.lastObservedOn && (!latest || tree.lastObservedOn > latest)
        ? tree.lastObservedOn
        : latest,
    null,
  );
  const ledger = [
    { label: "projects on the map", value: projects.length as number | string },
    { label: "regions of Ethiopia", value: regionCount },
    { label: "trees with a QR tag", value: trees.length },
    { label: "monitoring visits logged", value: visitTotal },
    ...(lastVisit ? [{ label: "latest field visit", value: formatCalendarDate(lastVisit) }] : []),
  ];

  return (
    <>
      {/* Hero: the atlas */}
      <section
        aria-labelledby="hero-title"
        className="on-dark relative -mt-px overflow-hidden canopy-backdrop text-white"
      >
        <div className="page-container grid grid-cols-1 items-center gap-10 pt-12 pb-10 md:pt-16 lg:grid-cols-12 lg:gap-6 lg:pt-14 lg:pb-12">
          <div className="lg:col-span-5">
            <p className="text-sm font-semibold text-lime motion-safe:animate-[intro-up_0.6s_var(--ease-out-soft)_var(--intro-delay,0s)_both]">
              Ethiopia Green Opportunity Exchange
            </p>
            <h1
              id="hero-title"
              className="mt-5 font-display text-[clamp(2.375rem,10.5vw,3.25rem)] leading-[0.98] font-semibold tracking-[-0.025em] text-white sm:text-[clamp(3rem,6.5vw,4.25rem)] lg:text-[clamp(3rem,4.3vw,4.5rem)] lg:leading-[0.95]"
            >
              <span className="block">
                <RiseWord delay={0.05}>Environmental</RiseWord>
              </span>{" "}
              <span className="block">
                <RiseWord delay={0.14}>progress,</RiseWord>
              </span>{" "}
              <span className="block text-lime">
                <RiseWord delay={0.24}>made</RiseWord> <RiseWord delay={0.32}>visible.</RiseWord>
              </span>
            </h1>
            <p className="mt-6 font-display text-xl leading-snug font-medium text-white motion-safe:animate-[intro-up_0.8s_var(--ease-out-soft)_calc(var(--intro-delay,0s)_+_0.55s)_both] md:text-[1.375rem]">
              A clearer picture of Ethiopia&apos;s greener future.
            </p>
            <p className="mt-6 max-w-md text-lg leading-[1.8] text-mint motion-safe:animate-[intro-up_0.8s_var(--ease-out-soft)_calc(var(--intro-delay,0s)_+_0.66s)_both]">
              Bringing environmental action into focus. Connecting places, people and the progress
              shaping our environment.
            </p>
            <div className="mt-8 grid grid-cols-1 gap-3 motion-safe:animate-[intro-up_0.8s_var(--ease-out-soft)_calc(var(--intro-delay,0s)_+_1.1s)_both] sm:flex sm:flex-wrap">
              <Link
                href={MAP_VIEW_HREF}
                className={buttonVariants({ variant: "signal", size: "lg", className: "group" })}
              >
                <MapIcon aria-hidden="true" className="size-4" />
                Open the project map
              </Link>
              <Link
                href="/projects"
                className={buttonVariants({ variant: "onDark", size: "lg", className: "group" })}
              >
                Browse all projects
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-7 lg:-mr-8">
            <HeroAtlas projects={projects} initialSlug={HOME_FEATURES.leadProjectSlug} />
          </div>
        </div>
        <div className="border-t border-white/[0.08]">
          <div className="page-container py-6 md:py-7">
            <h2 className="sr-only">In the record today</h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
              {ledger.map(({ label, value }, index) => (
                <div key={label} className="flex flex-col-reverse gap-0.5">
                  <dt className="text-sm text-mint">{label}</dt>
                  <dd className="font-display text-2xl font-semibold text-white tabular-nums">
                    {typeof value === "number" ? (
                      <RollingNumber value={value} delay={0.9 + index * 0.12} />
                    ) : (
                      <span className="inline-block motion-safe:animate-[intro-up_0.6s_var(--ease-out-soft)_calc(var(--intro-delay,0s)_+_1.5s)_both]">
                        {value}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Why E-GOX exists, and how one record fits together */}
      <section aria-labelledby="why-title" className="py-20 md:py-28">
        <div className="page-container grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
            <h2 id="why-title" className="font-display text-display-lg font-semibold text-ink">
              <RevealWords text="Progress you can follow." />
            </h2>
            <div className="mt-7 max-w-xl space-y-5 text-lede text-ink-soft">
              <p>
                A planting day is easy to see. The visits that follow, the losses and the
                recoveries, usually are not, so nobody outside a project can tell what was planted,
                where it stands or whether it survived.
              </p>
              <p>
                E-GOX keeps that follow-up in the open, in one record with three layers: the
                project, each tree it planted, and every visit to that tree.
              </p>
            </div>
            <div className="mt-9">
              <ArrowLink href="/about">How records are kept</ArrowLink>
            </div>
          </div>

          {recordTree && (
            <div className="lg:col-span-7">
              <h3 className="font-semibold text-ink">Every project has a story</h3>
              <p className="mt-1 text-[0.9375rem] text-ink-muted">
                Shown with one tree from the register, as it stands today.
              </p>
              <ScrollThread className="mt-7">
                <ol className="relative space-y-3">
                  {recordTree.project && (
                    <RecordLayer
                      icon={FolderTree}
                      layer="Project"
                      role="Where the work is, what kind it is, and its stage."
                      href={`/projects/${recordTree.project.slug}` as Route}
                      cta="Open the project"
                    >
                      <p className="font-display text-lg leading-snug font-semibold text-ink">
                        {recordTree.project.name}
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.875rem] text-ink-soft">
                        <ProjectStatusBadge status={recordTree.project.status} size="sm" />
                        {PROJECT_CATEGORY_INFO[recordTree.project.category].label},{" "}
                        {recordTree.region}
                      </p>
                    </RecordLayer>
                  )}
                  <RecordLayer
                    icon={QrCode}
                    layer="Tree"
                    role="A permanent ID, a QR tag on the tree, and where it grows."
                    href={treeHref(recordTree.publicId)}
                    cta="Open the tree"
                  >
                    <p className="font-display text-lg leading-snug font-semibold text-ink">
                      <span className="italic">{recordTree.species}</span>
                      {recordTree.commonName && (
                        <span className="font-sans text-base font-normal text-ink-soft">
                          , {recordTree.commonName}
                        </span>
                      )}
                    </p>
                    <p className="mt-2 text-[0.875rem] text-ink-soft">
                      <span className="font-mono text-ink">{recordTree.publicId}</span>, planted{" "}
                      {formatCalendarDate(recordTree.plantedOn)} at {recordTree.locality}
                    </p>
                  </RecordLayer>
                  {latestVisit && (
                    <RecordLayer
                      icon={CalendarCheck}
                      layer="Visit"
                      role="What a monitor saw on a dated visit, kept in order, setbacks included."
                      href={treeHref(recordTree.publicId)}
                      cta={`See all ${recordTree.events.length} visits`}
                    >
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <time
                          dateTime={latestVisit.observedOn}
                          className="font-mono text-[0.875rem] font-medium text-ink"
                        >
                          {formatCalendarDate(latestVisit.observedOn)}
                        </time>
                        <TreeStatusBadge status={latestVisit.condition} size="sm" />
                      </p>
                      <p className="mt-2 text-[0.9375rem] text-ink">{latestVisit.note}</p>
                      <p className="mt-1 text-[0.8125rem] text-ink-muted">
                        Recorded by {latestVisit.recordedBy}
                      </p>
                    </RecordLayer>
                  )}
                </ol>
              </ScrollThread>
            </div>
          )}
        </div>
      </section>

      {/* Projects: their stages, a few of them, and the kinds of work */}
      <section
        aria-labelledby="on-the-ground"
        className="border-t border-line bg-cloud py-20 md:py-28"
      >
        <div className="page-container">
          <InView className="reveal-stagger grid grid-cols-1 items-end gap-6 lg:grid-cols-12 lg:gap-16">
            <h2
              id="on-the-ground"
              className="font-display text-display-lg font-semibold text-ink lg:col-span-7"
            >
              <RevealWords text="Environmental work across Ethiopia." />
            </h2>
            <p className="max-w-xl text-lede text-ink-soft lg:col-span-5">
              From highland reforestation to a solar-powered nursery in Afar, {projects.length}{" "}
              projects across {regionCount} regions keep the same record: where they are, what stage
              they have reached and what has changed.
            </p>
          </InView>

          <div className="mt-12 rounded-card bg-white p-5 shadow-soft sm:p-7 md:mt-14">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <p className="font-semibold text-ink">Projects by stage</p>
              <p className="text-[0.8125rem] text-ink-muted">Choose a stage to see its projects</p>
            </div>
            <InView className="group/bar mt-5">
              <div aria-hidden="true" className="flex h-3 gap-1 overflow-hidden rounded-full">
                {PROJECT_STATUSES.filter((status) => stageCounts[status] > 0).map(
                  (status, index) => (
                    <span
                      key={status}
                      className="h-full origin-left transition-transform duration-700 ease-[var(--ease-out-soft)] group-data-[inview=waiting]/bar:scale-x-0 first:rounded-l-full last:rounded-r-full"
                      style={{
                        flexGrow: stageCounts[status],
                        backgroundColor: PROJECT_STATUS_COLOR[status].light,
                        transitionDelay: `${index * 120}ms`,
                        ...(status === "planned" ? { opacity: 0.45 } : {}),
                      }}
                    />
                  ),
                )}
              </div>
            </InView>
            <ul className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line md:grid-cols-4">
              {PROJECT_STATUSES.map((status) => (
                <li key={status} className="bg-white">
                  <Link
                    href={`/projects${projectFiltersToQueryString({ status })}` as Route}
                    className="group flex h-full flex-col gap-2 px-5 py-5 transition-colors outline-none hover:bg-cloud focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:ring-inset"
                  >
                    <span className="flex items-baseline gap-2.5">
                      <span className="font-display text-5xl leading-none font-medium text-ink tabular-nums transition-colors group-hover:text-canopy-700">
                        {stageCounts[status]}
                      </span>{" "}
                      <span className="inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-ink">
                        <StatusDot tone={PROJECT_STATUS_TONE[status]} />
                        {PROJECT_STATUS_INFO[status].label.toLowerCase()}
                      </span>
                    </span>
                    <span className="text-[0.8125rem] leading-snug text-ink-muted">
                      {PROJECT_STATUS_INFO[status].description}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <InView as="ul" className="reveal-stagger mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {featured.map((project, index) => (
              <li key={project.id} className={index < 2 ? "flex" : "hidden sm:flex"}>
                <ProjectCard project={project} className="w-full" />
              </li>
            ))}
          </InView>

          <nav aria-labelledby="kinds-of-work" className="mt-14">
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-line-strong pb-4">
              <div>
                <h3 id="kinds-of-work" className="font-display text-xl font-semibold text-ink">
                  By kind of work
                </h3>
                <p className="mt-1 text-sm text-ink-muted">
                  Each kind of work opens the directory already filtered.
                </p>
              </div>
              <ArrowLink href="/projects">View all {projects.length} projects</ArrowLink>
            </div>
            <InView
              as="ul"
              className="reveal-stagger grid grid-cols-1 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3"
            >
              {PROJECT_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICON[category];
                const count = projects.filter((project) => project.category === category).length;
                return (
                  <li key={category} className="border-b border-line">
                    <Link
                      href={`/projects${projectFiltersToQueryString({ category })}` as Route}
                      className="group grid grid-cols-[2.75rem_1fr_auto] items-center gap-x-4 py-5 outline-none focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:ring-offset-4 focus-visible:ring-offset-cloud"
                    >
                      <span className="flex size-11 items-center justify-center rounded-2xl border border-line bg-white text-canopy-600 transition-colors duration-200 group-hover:border-canopy-900 group-hover:bg-canopy-900 group-hover:text-lime">
                        <Icon aria-hidden="true" className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink transition-colors group-hover:text-canopy-600">
                          {PROJECT_CATEGORY_INFO[category].label}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[0.8125rem] leading-snug text-ink-muted">
                          {PROJECT_CATEGORY_INFO[category].description}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-sm font-medium text-ink-soft tabular-nums">
                        {count}
                        <span className="sr-only">{count === 1 ? " project" : " projects"}</span>
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 text-ink-muted transition-[color,transform] duration-200 group-hover:text-canopy-600 motion-safe:group-hover:translate-x-0.5"
                        />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </InView>
          </nav>
        </div>
      </section>

      {/* Tree identity */}
      {recordTree && (
        <section
          id="tree-identity"
          aria-labelledby="tree-identity-title"
          className="scroll-mt-16 overflow-hidden py-20 md:py-28"
        >
          <div className="page-container grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-10">
            <InView className="reveal-stagger lg:col-span-6">
              <h2
                id="tree-identity-title"
                className="font-display text-display-lg font-semibold text-ink"
              >
                <RevealWords text="Give every tree a record." />
              </h2>
              <p className="mt-6 max-w-lg text-lede text-ink-soft">
                Each tree has a permanent ID and a QR tag. Scan the tag beside this text with your
                phone camera, or open the profile here, to see where the tree grows, who planted it
                and how it has done at every visit.
              </p>
              <ol className="mt-9 max-w-lg border-t border-line-strong">
                {TREE_STEPS.map(({ icon: Icon, title, detail }) => (
                  <li
                    key={title}
                    className="grid grid-cols-[3rem_1fr] gap-x-2 border-b border-line-strong py-5"
                  >
                    <span className="flex size-9 items-center justify-center rounded-xl bg-cloud text-canopy-600">
                      <Icon aria-hidden="true" className="size-[1.125rem]" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">{title}</p>
                      <p className="mt-1 text-[0.9375rem] text-ink-soft">{detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Form action="/trees" className="mt-9 max-w-lg">
                <label htmlFor="tag-lookup" className="text-sm font-semibold text-ink">
                  Holding a tree tag?
                </label>
                <div className="relative mt-3">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
                  />
                  <input
                    id="tag-lookup"
                    name="q"
                    type="search"
                    required
                    maxLength={80}
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="Type the ID, e.g. EGX-T-W4NZ2A"
                    className={inputVariants({
                      size: "lg",
                      className:
                        "pr-36 pl-11 font-mono uppercase shadow-soft placeholder:font-sans placeholder:normal-case",
                    })}
                  />
                  <button
                    type="submit"
                    className={buttonVariants({
                      size: "sm",
                      className: "absolute top-1/2 right-1.5 -translate-y-1/2",
                    })}
                  >
                    Find the tree
                  </button>
                </div>
              </Form>
              <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
                <ArrowLink href={treeHref(recordTree.publicId)}>
                  Open this tree&rsquo;s profile
                </ArrowLink>
                <ArrowLink href="/trees">Browse all trees</ArrowLink>
              </div>
            </InView>
            <div className="relative lg:col-span-6">
              <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-end sm:justify-center lg:gap-0">
                <Parallax
                  distance={28}
                  className="order-2 shrink-0 sm:order-1 sm:mb-10 lg:relative lg:z-10 lg:-mr-10"
                >
                  <TreeQrTag
                    qr={recordQr}
                    publicId={recordTree.publicId}
                    species={recordTree.species}
                    size="sm"
                    scanning
                    className="lg:-rotate-3"
                  />
                </Parallax>
                <Parallax distance={-14} className="order-1 w-full max-w-[22rem] sm:order-2">
                  <TreeRecordExcerpt tree={recordTree} />
                </Parallax>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* What sets E-GOX apart, and the way into the full story on About */}
      <section aria-labelledby="different-title" className="page-container pb-20 md:pb-28">
        <div className="on-dark relative overflow-hidden rounded-[2rem] canopy-backdrop px-6 py-12 text-white sm:px-10 md:px-14 md:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full border border-white/[0.05]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -left-16 size-64 rounded-full border border-lime/10"
          />
          <div className="relative grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col items-start lg:col-span-5">
              <p className="text-sm font-semibold text-lime">Why E-GOX</p>
              <h2
                id="different-title"
                className="mt-4 font-display text-display-md leading-[1.05] font-semibold md:text-display-lg"
              >
                <RevealWords text="What makes E-GOX different." />
              </h2>
              <p className="mt-5 max-w-md text-[1.0625rem] leading-relaxed text-mint">
                A planting is easy to announce. E-GOX is built for everything that comes after it:
                where the work is, every tree it planted, and how each one is doing.
              </p>
              <Link
                href="/about"
                className={buttonVariants({
                  variant: "signal",
                  size: "lg",
                  className: "group mt-8",
                })}
              >
                Discover how E-GOX works
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
            <InView
              as="ul"
              className="reveal-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7"
            >
              {DIFFERENCES.map(({ icon: Icon, title, detail }) => (
                <li
                  key={title}
                  className="group rounded-card border border-white/10 bg-white/[0.04] p-6 transition-[border-color,background-color,translate] duration-300 hover:-translate-y-1 hover:border-lime/30 hover:bg-white/[0.07] motion-reduce:hover:translate-y-0"
                >
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-lime text-canopy-950 shadow-glow transition-transform duration-300 group-hover:scale-110">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <p className="mt-5 font-display text-xl font-semibold text-white">{title}</p>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-mint">{detail}</p>
                </li>
              ))}
            </InView>
          </div>
        </div>
      </section>
    </>
  );
}

/** What sets E-GOX apart; every point is something the product actually does. */
const DIFFERENCES = [
  {
    icon: Fingerprint,
    title: "Every tree has an identity",
    detail: "A permanent ID and a QR tag that opens the tree's public profile, no app needed.",
  },
  {
    icon: CalendarCheck,
    title: "Every visit is dated",
    detail: "Monitoring visits stay in order, with setbacks and losses kept, never rewritten.",
  },
  {
    icon: Layers,
    title: "One record, everywhere",
    detail:
      "The map, the directories and every profile read the same record, so they always agree.",
  },
  {
    icon: MessageSquareText,
    title: "Answers that show their sources",
    detail:
      "The assistant cites the records and reviewed publications it uses, and says when they don't cover a question.",
  },
];

/** One layer of the record in the homepage diagram, with a link to where it lives. */
function RecordLayer({
  icon: Icon,
  layer,
  role,
  href,
  cta,
  children,
}: {
  icon: typeof QrCode;
  layer: string;
  role: string;
  href: Route;
  cta: string;
  children: ReactNode;
}) {
  return (
    <li data-step className="group/step relative grid grid-cols-[3rem_1fr] gap-x-4">
      <span className="relative z-10 flex size-12 items-center justify-center rounded-2xl border border-line bg-white text-canopy-600 shadow-soft transition-[background-color,color,border-color,scale] duration-500 group-data-[lit=true]/step:scale-105 group-data-[lit=true]/step:border-canopy-900 group-data-[lit=true]/step:bg-canopy-900 group-data-[lit=true]/step:text-lime">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div className="rounded-card border border-line bg-white p-5 transition-[border-color,box-shadow] duration-500 group-data-[lit=true]/step:border-lime-ink/30 group-data-[lit=true]/step:shadow-soft">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-sm font-semibold text-lime-ink">{layer}</p>
          <p className="text-[0.8125rem] text-ink-muted">{role}</p>
        </div>
        <div className="mt-3">{children}</div>
        <div className="mt-4">
          <ArrowLink href={href}>{cta}</ArrowLink>
        </div>
      </div>
    </li>
  );
}
