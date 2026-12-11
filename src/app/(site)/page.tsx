import { ArrowRight, Map as MapIcon, QrCode, Route as RouteIcon, ScanLine } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { atlasPercent } from "@/components/geo/atlas-geometry";
import { AtlasSvg } from "@/components/geo/atlas-svg";
import { HeroAtlas } from "@/components/geo/hero-atlas";
import { SectionHeading } from "@/components/layout/section-heading";
import { ProjectCard } from "@/components/projects/project-card";
import { treeHref } from "@/components/trees/links";
import { TreeQrTag } from "@/components/trees/tree-qr-tag";
import { TreeRecordExcerpt } from "@/components/trees/tree-record-excerpt";
import { ArrowLink } from "@/components/ui/arrow-link";
import { CATEGORY_ICON } from "@/components/ui/category-label";
import { PROJECT_STATUS_COLOR } from "@/components/ui/status-badge";
import { HOME_FEATURES } from "@/config/editorial";
import { MAP_VIEW_HREF } from "@/config/navigation";
import { PROJECT_CATEGORIES, PROJECT_CATEGORY_INFO } from "@/domain/project";
import { projectFiltersToQueryString } from "@/domain/project-filters";
import type { ProjectSummary } from "@/domain/records";
import { getDb } from "@/server/db";
import { listProjects } from "@/server/repositories/projects";
import { treeQr } from "@/server/qr";
import { getTreeProfile } from "@/server/repositories/trees";

const NUMBER_WORDS = [
  "No",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
];

function countWord(count: number) {
  return NUMBER_WORDS[count] ?? String(count);
}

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
  const [projects, recordTree] = await Promise.all([
    listProjects(db),
    getTreeProfile(db, HOME_FEATURES.recordTreePublicId),
  ]);

  const bySlug = new Map(projects.map((project) => [project.slug, project]));
  const featured = [HOME_FEATURES.leadProjectSlug, ...HOME_FEATURES.supportingProjectSlugs]
    .map((slug) => bySlug.get(slug))
    .filter((project): project is ProjectSummary => !!project);
  const recordQr = recordTree ? treeQr(recordTree.publicId) : null;
  const regionCount = new Set(projects.map((project) => project.region)).size;

  return (
    <>
      {/* Hero: the atlas */}
      <section
        aria-labelledby="hero-title"
        className="on-dark relative -mt-px overflow-hidden canopy-backdrop text-white"
      >
        <div className="page-container grid grid-cols-1 items-center gap-10 pt-12 pb-10 md:pt-16 lg:grid-cols-12 lg:gap-6 lg:pt-14 lg:pb-12">
          <div className="animate-rise lg:col-span-5">
            <p className="eyebrow text-lime">Ethiopia Green Opportunity Exchange</p>
            <h1
              id="hero-title"
              className="mt-5 font-display text-display-2xl font-semibold text-white"
            >
              Restoration you can <span className="text-lime">follow.</span>
            </h1>
            <p className="mt-7 max-w-md text-lede text-mint">
              Explore environmental projects across Ethiopia, see exactly where the work happens,
              and follow every tree from planting to its latest check-up.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href={MAP_VIEW_HREF}
                className="group inline-flex h-12 items-center gap-2.5 rounded-full bg-lime px-6 text-[0.9375rem] font-semibold text-canopy-950 transition-all duration-200 hover:bg-white"
              >
                <MapIcon aria-hidden="true" className="size-4" />
                Explore the map
              </Link>
              <Link
                href="/projects"
                className="inline-flex h-12 items-center rounded-full border border-white/20 px-6 text-[0.9375rem] font-semibold text-white transition-colors duration-200 hover:border-white/50 hover:bg-white/[0.04]"
              >
                Browse projects
              </Link>
            </div>
          </div>
          <div className="animate-rise [animation-delay:120ms] lg:col-span-7 lg:-mr-8">
            <HeroAtlas projects={projects} initialSlug={HOME_FEATURES.leadProjectSlug} />
          </div>
        </div>
      </section>

      {/* Projects */}
      <section aria-labelledby="on-the-ground" className="py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="on-the-ground"
            kicker="On the ground"
            title={
              <>
                {countWord(projects.length)} initiatives.
                <br />
                One shared record.
              </>
            }
            lede={`From highland reforestation to a solar-powered nursery in Afar, ${projects.length} projects across ${regionCount} regions keep the same record: where they are, what stage they have reached and what has changed.`}
          />
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 md:mt-16 xl:grid-cols-4">
            {featured.map((project) => (
              <li key={project.id} className="flex">
                <ProjectCard project={project} className="w-full" />
              </li>
            ))}
          </ul>
          <div className="mt-10 flex justify-center">
            <Link
              href="/projects"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-cloud px-6 text-[0.9375rem] font-semibold text-ink transition-colors hover:bg-cloud-strong"
            >
              View all {projects.length} projects
              <ArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Tree identity */}
      {recordTree && (
        <section
          id="tree-identity"
          aria-labelledby="tree-identity-title"
          className="scroll-mt-16 overflow-hidden bg-cloud py-20 md:py-28"
        >
          <div className="page-container grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6">
              <p className="eyebrow text-lime-ink">Tree identity</p>
              <h2
                id="tree-identity-title"
                className="mt-5 font-display text-display-lg font-semibold text-ink"
              >
                Every tree carries its own story.
              </h2>
              <p className="mt-6 max-w-lg text-lede text-ink-soft">
                Each tree has a permanent ID and a QR tag. Scan the tag beside this text with your
                phone camera, or open the profile here, to see where the tree grows, who planted it
                and how it has done at every visit.
              </p>
              <ol className="mt-10 max-w-lg border-t border-line-strong">
                {TREE_STEPS.map(({ icon: Icon, title, detail }, index) => (
                  <li
                    key={title}
                    className="grid grid-cols-[3rem_1fr] gap-x-2 border-b border-line-strong py-5"
                  >
                    <span className="flex size-9 items-center justify-center rounded-xl bg-white text-canopy-600 shadow-soft">
                      <Icon aria-hidden="true" className="size-[1.125rem]" />
                    </span>
                    <div>
                      <p className="font-semibold text-ink">
                        <span className="mr-2 font-mono text-xs text-ink-muted">0{index + 1}</span>
                        {title}
                      </p>
                      <p className="mt-1 text-[0.9375rem] text-ink-soft">{detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
                <Link
                  href={treeHref(recordTree.publicId)}
                  className="group inline-flex h-12 items-center gap-2 rounded-full bg-canopy-900 px-6 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-canopy-700"
                >
                  Open this tree&rsquo;s profile
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                  />
                </Link>
                <ArrowLink href="/trees">Browse all trees</ArrowLink>
              </div>
            </div>
            <div className="relative lg:col-span-6">
              <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-end sm:justify-center lg:gap-0">
                <TreeQrTag
                  qr={recordQr}
                  publicId={recordTree.publicId}
                  species={recordTree.species}
                  size="sm"
                  className="order-2 shrink-0 sm:order-1 sm:mb-10 lg:relative lg:z-10 lg:-mr-10 lg:-rotate-3"
                />
                <div className="order-1 w-full max-w-[22rem] sm:order-2">
                  <TreeRecordExcerpt tree={recordTree} />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Categories */}
      <section aria-labelledby="kinds-of-work" className="py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="kinds-of-work"
            kicker="Kinds of work"
            title="Find work by what it does."
            lede="Projects are grouped by what they change on the ground. Choose a category to see its projects."
          />
          <ul className="mt-12 grid grid-cols-2 gap-3 md:mt-16 md:grid-cols-3 md:gap-4 xl:grid-cols-6">
            {PROJECT_CATEGORIES.map((category) => {
              const Icon = CATEGORY_ICON[category];
              const count = projects.filter((project) => project.category === category).length;
              const href = `/projects${projectFiltersToQueryString({ category })}` as Route;
              return (
                <li key={category} className="flex">
                  <Link
                    href={href}
                    className="group flex min-h-44 w-full flex-col justify-between rounded-card bg-cloud p-5 transition-all duration-300 ease-[var(--ease-out-soft)] hover:-translate-y-1 hover:bg-canopy-900 motion-reduce:hover:translate-y-0"
                  >
                    <span className="flex size-10 items-center justify-center rounded-xl bg-white text-canopy-600 transition-colors duration-300 group-hover:bg-white/10 group-hover:text-lime">
                      <Icon aria-hidden="true" className="size-5" />
                    </span>
                    <span>
                      <span className="block font-semibold text-ink transition-colors duration-300 group-hover:text-white">
                        {PROJECT_CATEGORY_INFO[category].label}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-[0.8125rem] text-ink-muted transition-colors duration-300 group-hover:text-mint">
                        {count} {count === 1 ? "project" : "projects"}
                        <ArrowRight
                          aria-hidden="true"
                          className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Closing call to action */}
      <section aria-labelledby="map-cta" className="page-container pb-20 md:pb-28">
        <div className="on-dark relative grid grid-cols-1 items-center gap-10 overflow-hidden rounded-[2rem] canopy-backdrop px-6 py-14 text-white sm:px-12 md:py-16 lg:grid-cols-2 lg:gap-12 lg:px-16">
          <div className="relative z-10">
            <p className="eyebrow text-lime">The project map</p>
            <h2 id="map-cta" className="mt-5 font-display text-display-lg font-semibold">
              See every project in its place.
            </h2>
            <p className="mt-5 max-w-lg text-lede text-mint">
              Zoom across Ethiopia&rsquo;s regions, filter by category, status and region, and open
              any project straight from the map.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-6">
              <Link
                href={MAP_VIEW_HREF}
                className="inline-flex h-12 items-center gap-2.5 rounded-full bg-lime px-6 text-[0.9375rem] font-semibold text-canopy-950 transition-colors duration-200 hover:bg-white"
              >
                <MapIcon aria-hidden="true" className="size-4" />
                Open the map
              </Link>
              <ArrowLink href="/about" tone="dark">
                About E-GOX
              </ArrowLink>
            </div>
          </div>
          <div aria-hidden="true" className="relative mx-auto w-full max-w-[34rem]">
            <AtlasSvg tone="dark" />
            {projects.map((project) => {
              const { left, top } = atlasPercent(project);
              const color = PROJECT_STATUS_COLOR[project.status].dark;
              return (
                <span
                  key={project.slug}
                  className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-canopy-950/60"
                  style={{
                    left: `${left}%`,
                    top: `${top}%`,
                    ...(project.status === "planned"
                      ? { boxShadow: `inset 0 0 0 2px ${color}` }
                      : { backgroundColor: color }),
                  }}
                />
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
