import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProjectStatusBadge } from "@/components/ui/status-badge";
import { PROJECT_STATUS_INFO, PROJECT_STATUSES } from "@/domain/project";

export const metadata: Metadata = {
  title: "About",
  description:
    "The mission of E-GOX, how its records connect and are kept, and the sources behind its maps.",
};

const sections = [
  { id: "mission", title: "Mission" },
  { id: "how-records-connect", title: "How records connect" },
  { id: "how-records-are-kept", title: "How records are kept" },
  { id: "project-status", title: "Project status" },
  { id: "credits", title: "Maps and credits" },
] as const;

const recordChain = [
  {
    term: "Project",
    detail: "An initiative with a category, a status, a region and a site.",
  },
  {
    term: "Site",
    detail: "Where the work happens, given as a locality and coordinates.",
  },
  {
    term: "Tree",
    detail: "An individual planting with a permanent public identifier such as EGX-T-W4NZ2A.",
  },
  {
    term: "Monitoring visit",
    detail: "A dated observation of a tree's condition, kept in order and never overwritten.",
  },
] as const;

const practices = [
  {
    term: "Species and seasons",
    detail:
      "Trees are native or long established where they grow, and planting follows the main (kiremt) or southern (belg) rains.",
  },
  {
    term: "Locations",
    detail:
      "Each site is recorded as a locality and coordinates, and is shown within Ethiopia's current regional boundaries.",
  },
  {
    term: "Monitoring",
    detail:
      "Every visit is dated and kept in order, including losses and setbacks, so a tree's history is never rewritten.",
  },
  {
    term: "Status changes",
    detail: "Each change of a project's status is dated and kept in its history.",
  },
] as const;

const credits = [
  {
    term: "Map data",
    detail: (
      <>
        Regional boundaries and the interactive base map are built from{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          className="font-medium text-canopy-600 underline underline-offset-4 hover:text-canopy-900"
        >
          OpenStreetMap
        </a>{" "}
        data © OpenStreetMap contributors, available under the Open Database Licence.
      </>
    ),
  },
  {
    term: "Map tiles",
    detail: "Vector tiles served by OpenFreeMap, using the OpenMapTiles schema.",
  },
  {
    term: "Rivers and lakes",
    detail: "Natural Earth (public domain), used for the overview maps.",
  },
  {
    term: "Typefaces",
    detail: "Bricolage Grotesque, Geist and Geist Mono, under the SIL Open Font Licence.",
  },
] as const;

function SectionTitle({ id, kicker, children }: { id: string; kicker: string; children: string }) {
  return (
    <>
      <p className="kicker text-lime-ink">{kicker}</p>
      <h2 id={id} className="mt-2 font-display text-display-md font-semibold text-ink">
        {children}
      </h2>
    </>
  );
}

export default function AboutPage() {
  return (
    <>
      <header className="on-dark canopy-backdrop text-white">
        <div className="page-container pt-16 pb-16 md:pt-24 md:pb-24">
          <p className="kicker text-lime">About E-GOX</p>
          <h1 className="mt-5 max-w-4xl animate-rise font-display text-display-xl font-semibold">
            Environmental action, recorded so it can be followed.
          </h1>
          <p className="mt-7 max-w-2xl text-lede text-mint">
            E-GOX, the Ethiopia Green Opportunity Exchange, brings environmental initiatives across
            Ethiopia into one connected set of records: what is being done, where, and how it
            develops over time.
          </p>
        </div>
      </header>

      <div className="page-container grid grid-cols-1 gap-12 py-16 md:py-24 lg:grid-cols-12 lg:gap-8">
        <nav aria-label="On this page" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-28">
            <p className="kicker text-ink-muted">On this page</p>
            <ol className="mt-4 space-y-1">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block rounded-full px-3 py-1.5 text-[0.9375rem] text-ink-soft transition-colors hover:bg-cloud hover:text-ink"
                  >
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="max-w-2xl space-y-20 lg:col-span-8 lg:col-start-5">
          <section aria-labelledby="mission" className="scroll-mt-28">
            <SectionTitle id="mission" kicker="Why E-GOX">
              Mission
            </SectionTitle>
            <div className="mt-6 space-y-4 text-[1.0625rem] leading-relaxed text-ink-soft">
              <p>
                Environmental work is often hard to see from the outside. A planting day is
                announced, and then the trail goes quiet: which trees survived, where the work
                happened and what changed are rarely easy to find.
              </p>
              <p>
                E-GOX makes that trail visible. Each initiative has a public record, each tree has
                its own identity, and every monitoring visit is kept in date order, including
                setbacks and losses. The aim is a record people can understand and follow.
              </p>
            </div>
          </section>

          <section aria-labelledby="how-records-connect" className="scroll-mt-28">
            <SectionTitle id="how-records-connect" kicker="One source of truth">
              How records connect
            </SectionTitle>
            <p className="mt-6 text-[1.0625rem] text-ink-soft">
              Every page reads from one set of records, so a change made in one place appears
              everywhere it is shown: in the directory, on the map and on each profile.
            </p>
            <ol className="mt-8 grid gap-3 sm:grid-cols-2">
              {recordChain.map((item, index) => (
                <li key={item.term} className="rounded-2xl bg-cloud p-5">
                  <span className="font-mono text-xs text-ink-muted">0{index + 1}</span>
                  <p className="mt-2 font-semibold text-ink">{item.term}</p>
                  <p className="mt-1 text-[0.9375rem] text-ink-soft">{item.detail}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="how-records-are-kept" className="scroll-mt-28">
            <SectionTitle id="how-records-are-kept" kicker="Method">
              How records are kept
            </SectionTitle>
            <dl className="mt-8 divide-y divide-line border-y border-line">
              {practices.map(({ term, detail }) => (
                <div key={term} className="grid gap-1 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6">
                  <dt className="font-semibold text-ink">{term}</dt>
                  <dd className="text-[0.9375rem] text-ink-soft">{detail}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="project-status" className="scroll-mt-28">
            <SectionTitle id="project-status" kicker="Reading a record">
              Project status
            </SectionTitle>
            <p className="mt-6 text-[1.0625rem] text-ink-soft">
              A status describes where an initiative stands. Changes are dated and kept in the
              project&rsquo;s history.
            </p>
            <dl className="mt-8 grid gap-3 sm:grid-cols-2">
              {PROJECT_STATUSES.map((status) => (
                <div key={status} className="rounded-2xl border border-line p-5">
                  <dt>
                    <ProjectStatusBadge status={status} />
                  </dt>
                  <dd className="mt-3 text-[0.9375rem] text-ink-soft">
                    {PROJECT_STATUS_INFO[status].description}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="credits" className="scroll-mt-28">
            <SectionTitle id="credits" kicker="Attribution">
              Maps and credits
            </SectionTitle>
            <dl className="mt-8 divide-y divide-line border-y border-line">
              {credits.map(({ term, detail }) => (
                <div key={term} className="grid gap-1 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6">
                  <dt className="font-semibold text-ink">{term}</dt>
                  <dd className="text-[0.9375rem] text-ink-soft">{detail}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="rounded-card bg-canopy-900 p-8 text-white">
            <p className="font-display text-2xl font-semibold tracking-tight">
              Start with the projects.
            </p>
            <p className="mt-2 text-mint">Search, filter and see every initiative on the map.</p>
            <Button asChild variant="signal" size="lg" className="mt-6">
              <Link href="/projects">
                Browse projects
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
