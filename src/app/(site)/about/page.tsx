import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  FileText,
  ShieldCheck,
  CalendarCheck,
  ClipboardCheck,
  Fingerprint,
  FolderOpen,
  History,
  Layers,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Quote,
  Sprout,
  TreePine,
  Type,
  Waves,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/layout/section-heading";
import { formatCalendarDate } from "@/domain/calendar-date";
import { loadKnowledgeDocuments } from "@/server/assistant/knowledge";
import { Button } from "@/components/ui/button";
import { PROJECT_STATUS_COLOR, ProjectStatusBadge } from "@/components/ui/status-badge";
import { MAP_VIEW_HREF } from "@/config/navigation";
import { PROJECT_STATUS_INFO, PROJECT_STATUSES } from "@/domain/project";

export const metadata: Metadata = {
  title: "About",
  description:
    "The mission of E-GOX, how its records connect and are kept, and the sources behind its maps.",
};

const commitments = [
  {
    icon: FolderOpen,
    title: "A public record for every initiative",
    detail: "Category, stage, region and site, in one place.",
  },
  {
    icon: Fingerprint,
    title: "An identity for every tree",
    detail: "A permanent ID and a QR tag that opens its profile.",
  },
  {
    icon: CalendarCheck,
    title: "Every visit kept in order",
    detail: "Setbacks and losses included, never rewritten.",
  },
] as const;

const recordChain = [
  {
    term: "Project",
    icon: FolderOpen,
    detail: "An initiative with a category, a status, a region and a site.",
  },
  {
    term: "Site",
    icon: MapPin,
    detail: "Where the work happens, given as a locality and coordinates.",
  },
  {
    term: "Tree",
    icon: TreePine,
    detail: "An individual planting with a permanent public identifier such as EGX-T-W4NZ2A.",
  },
  {
    term: "Monitoring visit",
    icon: ClipboardCheck,
    detail: "A dated observation of a tree's condition, kept in order and never overwritten.",
  },
] as const;

const practices = [
  {
    term: "Species and seasons",
    icon: Sprout,
    detail:
      "Trees are native or long established where they grow, and planting follows the main (kiremt) or southern (belg) rains.",
  },
  {
    term: "Locations",
    icon: LocateFixed,
    detail:
      "Each site is recorded as a locality and coordinates, and is shown within Ethiopia's current regional boundaries.",
  },
  {
    term: "Monitoring",
    icon: CalendarCheck,
    detail:
      "Every visit is dated and kept in order, including losses and setbacks, so a tree's history is never rewritten.",
  },
  {
    term: "Status changes",
    icon: History,
    detail: "Each change of a project's status is dated and kept in its history.",
  },
] as const;

const credits = [
  {
    term: "Map data",
    icon: MapIcon,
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
    icon: Layers,
    detail: "Vector tiles served by OpenFreeMap, using the OpenMapTiles schema.",
  },
  {
    term: "Rivers and lakes",
    icon: Waves,
    detail: "Natural Earth (public domain), used for the overview maps.",
  },
  {
    term: "Typefaces",
    icon: Type,
    detail: "Bricolage Grotesque, Geist and Geist Mono, under the SIL Open Font Licence.",
  },
] as const;

export default function AboutPage() {
  const knowledge = loadKnowledgeDocuments();
  const notes = knowledge.filter((doc) => doc.kind === "note");
  const publications = knowledge.filter((doc) => doc.kind === "publication");
  return (
    <>
      <header className="on-dark relative overflow-hidden canopy-backdrop text-white">
        <div className="page-container flex flex-col items-center pt-16 pb-20 text-center md:pt-24 md:pb-28">
          <p className="eyebrow text-lime">About E-GOX</p>
          <h1 className="mt-6 animate-rise font-display text-display-lg font-semibold text-balance md:text-display-xl">
            <span className="block">Environmental action,</span>
            <span className="block text-lime">recorded so it can be followed.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-lede text-mint">
            E-GOX, the Ethiopia Green Opportunity Exchange, brings initiatives across Ethiopia into
            one connected set of records: what is being done, where, and how it develops over time.
          </p>
          <nav aria-label="On this page" className="mt-10">
            <ul className="flex flex-wrap justify-center gap-2">
              {[
                ["#mission", "Mission"],
                ["#how-records-connect", "How records connect"],
                ["#how-records-are-kept", "Method"],
                ["#project-status", "Status"],
                ["#knowledge", "Knowledge base"],
                ["#credits", "Credits"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="inline-flex h-9 items-center rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm font-medium text-mint transition-colors hover:border-white/30 hover:text-white"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* Mission: a statement card beside three commitments. */}
      <section aria-labelledby="mission" className="scroll-mt-28 py-20 md:py-28">
        <div className="page-container">
          <p className="eyebrow text-lime-ink">Our mission</p>
          <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="on-dark relative flex flex-col justify-between overflow-hidden rounded-[2rem] bg-canopy-900 p-8 text-white md:p-10 lg:col-span-7">
              <Quote aria-hidden="true" className="size-10 text-lime" />
              <h2
                id="mission"
                className="mt-10 font-display text-display-md leading-tight font-semibold"
              >
                A planting day is announced, then the trail goes quiet. We keep it going.
              </h2>
              <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-mint">
                Which trees survived, where the work happened and what changed should be easy to
                find. E-GOX makes that trail visible, for anyone, on any phone.
              </p>
            </div>
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">
              {commitments.map(({ icon: Icon, title, detail }) => (
                <li
                  key={title}
                  className="flex gap-4 rounded-[1.5rem] border border-line bg-white p-6 shadow-soft sm:flex-col lg:flex-row"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime/25 text-canopy-700">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-ink">{title}</p>
                    <p className="mt-1 text-[0.9375rem] text-ink-soft">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How records connect: a chain of four linked cards. */}
      <section
        aria-labelledby="how-records-connect"
        className="scroll-mt-28 bg-cloud py-20 md:py-28"
      >
        <div className="page-container">
          <SectionHeading
            id="how-records-connect"
            kicker="One source of truth"
            title="How records connect."
            lede="Every page reads from one set of records, so a change made in one place appears everywhere it is shown: in the directory, on the map and on each profile."
          />
          <ol className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
            {recordChain.map(({ term, detail, icon: Icon }, index) => (
              <li
                key={term}
                className="group relative flex flex-col rounded-[1.5rem] bg-white p-6 shadow-soft transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0"
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-2xl bg-canopy-900 text-lime">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-display text-3xl font-semibold text-ink-muted"
                  >
                    0{index + 1}
                  </span>
                </div>
                <p className="mt-8 font-display text-xl font-semibold text-ink">{term}</p>
                <p className="mt-2 text-[0.9375rem] text-ink-soft">{detail}</p>
                {index < recordChain.length - 1 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="absolute top-1/2 -right-3.5 z-10 hidden size-7 -translate-y-1/2 rounded-full bg-lime p-1.5 text-canopy-950 lg:block"
                  />
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Method: four practice cards in a bento grid. */}
      <section aria-labelledby="how-records-are-kept" className="scroll-mt-28 py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="how-records-are-kept"
            kicker="Method"
            title="How records are kept."
            lede="Four practices keep every record readable and honest about what happened on the ground."
          />
          <ul className="mt-12 grid grid-cols-1 gap-4 md:mt-16 md:grid-cols-2">
            {practices.map(({ term, detail, icon: Icon }, index) => (
              <li
                key={term}
                className={
                  index === 0 || index === 3
                    ? "on-dark flex gap-5 rounded-[1.5rem] bg-canopy-900 p-7 text-white"
                    : "flex gap-5 rounded-[1.5rem] border border-line bg-white p-7 shadow-soft"
                }
              >
                <span
                  className={
                    index === 0 || index === 3
                      ? "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-lime"
                      : "flex size-12 shrink-0 items-center justify-center rounded-2xl bg-lime/25 text-canopy-700"
                  }
                >
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <h3
                    className={
                      index === 0 || index === 3
                        ? "font-display text-xl font-semibold text-white"
                        : "font-display text-xl font-semibold text-ink"
                    }
                  >
                    {term}
                  </h3>
                  <p
                    className={
                      index === 0 || index === 3
                        ? "mt-2 text-[0.9375rem] text-mint"
                        : "mt-2 text-[0.9375rem] text-ink-soft"
                    }
                  >
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Status: one card per stage, coloured by its status. */}
      <section aria-labelledby="project-status" className="scroll-mt-28 bg-cloud py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="project-status"
            kicker="Reading a record"
            title="What a project's status means."
            lede="A status describes where an initiative stands. Each change is dated and kept in the project's history."
          />
          <dl className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
            {PROJECT_STATUSES.map((status) => (
              <div
                key={status}
                className="relative overflow-hidden rounded-[1.5rem] bg-white p-6 pt-8 shadow-soft"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{ backgroundColor: PROJECT_STATUS_COLOR[status].light }}
                />
                <dt>
                  <ProjectStatusBadge status={status} />
                </dt>
                <dd className="mt-5 text-[0.9375rem] text-ink-soft">
                  {PROJECT_STATUS_INFO[status].description}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Knowledge base: what the climate assistant answers from. */}
      <section aria-labelledby="knowledge" className="scroll-mt-28 bg-cloud py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="knowledge"
            kicker="Climate assistant"
            title="What the assistant knows."
            lede="It answers only from these sources and the live project and tree records, and cites them with every answer. Publications are summarised in E-GOX's own words from the pages listed."
          />
          <h3 className="mt-12 flex items-center gap-3 font-semibold text-ink md:mt-16">
            <span className="flex size-9 items-center justify-center rounded-xl bg-white text-canopy-700">
              <BookOpenText aria-hidden="true" className="size-4" />
            </span>
            Reviewed publications
          </h3>
          <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {publications.map((doc) => (
              <li
                key={doc.id}
                id={doc.id}
                className="flex scroll-mt-28 flex-col rounded-[1.5rem] border border-line bg-white p-6 transition-shadow duration-300 hover:shadow-soft"
              >
                <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-ink-muted uppercase">
                  {doc.publisher}
                </p>
                <a
                  href={doc.url ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 font-display text-lg leading-snug font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:text-canopy-600 hover:decoration-canopy-600"
                >
                  {doc.title}
                  <ArrowUpRight aria-hidden="true" className="ml-0.5 inline size-4 align-[-2px]" />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <p className="mt-4 flex-1 text-[0.8125rem] leading-relaxed text-ink-soft">
                  Sections used: {doc.sections.map((section) => section.heading).join("; ")}
                </p>
                <p className="mt-5 border-t border-line pt-4 text-xs text-ink-muted">
                  {doc.publishedAt && <>Published {doc.publishedAt} · </>}
                  {doc.accessedAt && <>Read {formatCalendarDate(doc.accessedAt)}</>}
                </p>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-[1.75rem] border border-line bg-white p-6 md:p-8 lg:col-span-7">
              <h3 className="flex items-center gap-3 font-semibold text-ink">
                <span className="flex size-9 items-center justify-center rounded-xl bg-cloud text-canopy-700">
                  <FileText aria-hidden="true" className="size-4" />
                </span>
                E-GOX guides
              </h3>
              <ul className="mt-5 space-y-3 text-[0.9375rem]">
                {notes.map((doc) => (
                  <li key={doc.id} id={doc.id} className="scroll-mt-28">
                    <p className="font-medium text-ink">{doc.title}</p>
                    <p className="text-[0.8125rem] text-ink-muted">
                      {doc.sections.map((section) => section.heading).join(" · ")}
                    </p>
                  </li>
                ))}
                <li>
                  <p className="font-medium text-ink">What E-GOX labels mean</p>
                  <p className="text-[0.8125rem] text-ink-muted">
                    Project statuses · Tree statuses · Project categories
                  </p>
                </li>
              </ul>
            </div>
            <div className="on-dark rounded-[1.75rem] bg-canopy-900 p-6 text-white md:p-8 lg:col-span-5">
              <h3 className="flex items-center gap-3 font-semibold">
                <span className="flex size-9 items-center justify-center rounded-xl bg-white/[0.08] text-lime">
                  <ShieldCheck aria-hidden="true" className="size-4" />
                </span>
                Your questions
              </h3>
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-mint">
                Conversations aren&apos;t saved. When AI answers are switched on, questions and the
                matching passages are sent to Google&apos;s Gemini API, and on its free tier Google
                may use them to improve its products, so please leave out personal details. Request
                limits use a one-way hash of your network address, never the address itself.
              </p>
              <Link
                href="/assistant"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-lime hover:text-white"
              >
                Ask the assistant
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Credits: compact source cards. */}
      <section aria-labelledby="credits" className="scroll-mt-28 py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="credits"
            kicker="Attribution"
            title="Maps and credits."
            lede="The maps and type on E-GOX are built from openly licensed work. These are the sources and their terms."
          />
          <dl className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
            {credits.map(({ term, detail, icon: Icon }) => (
              <div
                key={term}
                className="flex flex-col rounded-[1.5rem] border border-line bg-white p-6 transition-shadow duration-300 hover:shadow-soft"
              >
                <dt className="flex items-center gap-3 font-semibold text-ink">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-cloud text-canopy-700">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  {term}
                </dt>
                <dd className="mt-4 text-[0.875rem] leading-relaxed text-ink-soft">{detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="about-cta" className="page-container pb-20 md:pb-28">
        <div className="on-dark flex flex-col items-center rounded-[2rem] canopy-backdrop px-6 py-14 text-center text-white md:py-20">
          <h2 id="about-cta" className="font-display text-display-lg font-semibold">
            Start with the projects.
          </h2>
          <p className="mt-4 max-w-lg text-lede text-mint">
            Search and filter every initiative, then see where each one sits on the map.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button asChild variant="signal" size="lg">
              <Link href="/projects">
                Browse projects
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Link
              href={MAP_VIEW_HREF}
              className="inline-flex h-12 items-center rounded-full border border-white/20 px-6 text-[0.9375rem] font-semibold text-white transition-colors duration-200 hover:border-white/50 hover:bg-white/[0.04]"
            >
              Open the map
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
