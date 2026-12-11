import {
  ArrowRight,
  ArrowUpRight,
  Flag,
  Plus,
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
import { Button, buttonVariants } from "@/components/ui/button";
import { ProjectStatusBadge } from "@/components/ui/status-badge";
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

const faqs = [
  {
    question: "Are E-GOX records independently verified?",
    answer:
      "No. Each record shows who made it and when, and E-GOX keeps it as it was reported by the people named on it. A record is a dated account of what was seen, not an audit or a certification of environmental impact.",
  },
  {
    question: "How often are trees visited?",
    answer:
      "There is no fixed schedule. Every visit is dated on the tree's profile, so the gaps are visible: the rings around a tree are spaced by the time between visits.",
  },
  {
    question: "What happens when a tree dies?",
    answer:
      "It stays in the register, marked as lost, with the visit that found it. Losses and setbacks are recorded as statuses rather than removed, so a tree's history shows what actually happened.",
  },
  {
    question: "Where do the assistant's answers come from?",
    answer:
      "Only from the project and tree records and the guides and publications listed on this page. Every answer cites its sources, and when they don't cover a question the assistant says so instead of guessing.",
  },
  {
    question: "What does the QR tag on a tree contain?",
    answer:
      "Only the address of the tree's public profile. Scanning it opens that page; the code holds no personal details and needs no app.",
  },
  {
    question: "How exact are the positions on the map?",
    answer:
      "Each project's point marks its recorded site, and each tree's coordinates are on its profile, at the precision they were recorded. They are for finding a place, not for surveying it.",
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
            <span className="block">recorded so it can be followed.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-lede text-mint">
            E-GOX, the Ethiopia Green Opportunity Exchange, brings initiatives across Ethiopia into
            one connected set of records: what is being done, where, and how it develops over time.
          </p>
          <nav aria-label="On this page" className="mt-10">
            <ul className="mx-auto grid max-w-sm grid-cols-2 gap-2 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center">
              {[
                ["#mission", "Mission"],
                ["#how-records-connect", "How records connect"],
                ["#how-records-are-kept", "Method"],
                ["#knowledge", "Knowledge base"],
                ["#faq", "Questions"],
                ["#credits", "Credits"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a
                    href={href}
                    className="flex h-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] px-3 text-[0.8125rem] font-medium whitespace-nowrap text-mint transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime sm:inline-flex sm:h-9 sm:px-4 sm:text-sm"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      {/* Mission: one statement in large type, and what it commits E-GOX to. */}
      <section aria-labelledby="mission" className="scroll-mt-28 py-20 md:py-28">
        <div className="page-container grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <h2
            id="mission"
            className="font-display text-display-lg leading-[1.05] font-semibold text-balance text-ink lg:col-span-7"
          >
            A planting day is announced, then the trail goes quiet. We keep it going.
          </h2>
          <div className="lg:col-span-5 lg:pt-3">
            <p className="text-lede text-ink-soft">
              Which trees survived, where the work happened and what changed should be easy to find.
              E-GOX makes that trail visible, for anyone, on any phone.
            </p>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {commitments.map(({ icon: Icon, title, detail }) => (
                <li key={title} className="flex gap-4 py-5">
                  <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-canopy-600" />
                  <div>
                    <p className="font-semibold text-ink">{title}</p>
                    <p className="mt-0.5 text-[0.9375rem] text-ink-soft">{detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* How records connect: one chain, each link resting on the one before. */}
      <section
        aria-labelledby="how-records-connect"
        className="scroll-mt-28 bg-cloud py-20 md:py-28"
      >
        <div className="page-container">
          <SectionHeading
            id="how-records-connect"
            title="How records connect."
            lede="Every page reads from one set of records, so a change made in one place appears everywhere it is shown: in the directory, on the map and on each profile."
          />
          <ol className="relative mt-14 grid grid-cols-1 gap-10 before:absolute before:top-6 before:bottom-6 before:left-6 before:w-px before:bg-line-strong md:mt-16 lg:grid-cols-4 lg:gap-8 lg:before:top-6 lg:before:right-[12%] lg:before:bottom-auto lg:before:left-6 lg:before:h-px lg:before:w-auto">
            {recordChain.map(({ term, detail, icon: Icon }) => (
              <li key={term} className="relative grid grid-cols-[3rem_1fr] gap-x-5 lg:block">
                <span className="relative z-10 flex size-12 items-center justify-center rounded-full border border-line-strong bg-white text-canopy-600 shadow-soft">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div className="lg:mt-6 lg:pr-6">
                  <p className="font-display text-xl font-semibold text-ink">{term}</p>
                  <p className="mt-2 text-[0.9375rem] text-ink-soft">{detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Method: how records are kept, and what each status means, as one ruled list. */}
      <section aria-labelledby="how-records-are-kept" className="scroll-mt-28 py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="how-records-are-kept"
            title="How records are kept."
            lede="Four practices keep every record readable and honest about what happened on the ground."
          />
          <dl className="mt-12 border-t border-ink md:mt-16">
            {practices.map(({ term, detail, icon: Icon }) => (
              <div
                key={term}
                className="grid grid-cols-1 gap-2 border-b border-line py-6 md:grid-cols-12 md:gap-8"
              >
                <dt className="flex items-center gap-3 font-display text-xl font-semibold text-ink md:col-span-4">
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-canopy-600" />
                  {term}
                </dt>
                <dd className="text-[1.0625rem] leading-relaxed text-ink-soft md:col-span-8">
                  {detail}
                </dd>
              </div>
            ))}
            <div
              id="project-status"
              className="grid scroll-mt-28 grid-cols-1 gap-4 border-b border-line py-6 md:grid-cols-12 md:gap-8"
            >
              <dt className="flex items-center gap-3 font-display text-xl font-semibold text-ink md:col-span-4">
                <Flag aria-hidden="true" className="size-5 shrink-0 text-canopy-600" />
                What a project&apos;s status means
              </dt>
              <dd className="md:col-span-8">
                <ul className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
                  {PROJECT_STATUSES.map((status) => (
                    <li key={status} className="flex flex-col items-start gap-1.5">
                      <ProjectStatusBadge status={status} size="sm" />
                      <span className="text-[0.9375rem] text-ink-soft">
                        {PROJECT_STATUS_INFO[status].description}
                      </span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Knowledge base: what the climate assistant answers from. */}
      <section aria-labelledby="knowledge" className="scroll-mt-28 bg-cloud py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="knowledge"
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
                <p className="text-[0.8125rem] font-medium text-ink-muted">{doc.publisher}</p>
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

      {/* Questions people ask, answered plainly. */}
      <section aria-labelledby="faq" className="scroll-mt-28 py-20 md:py-28">
        <div className="page-container grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-4">
            <h2 id="faq" className="font-display text-display-lg font-semibold text-ink">
              Questions, answered plainly.
            </h2>
            <p className="mt-5 text-lede text-ink-soft">
              What a record can tell you, and what it can&apos;t.
            </p>
          </div>
          <div className="divide-y divide-line border-y border-line lg:col-span-8">
            {faqs.map(({ question, answer }) => (
              <details key={question} name="faq" className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-semibold text-ink transition-colors outline-none hover:text-canopy-600 focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:ring-offset-4 md:text-xl [&::-webkit-details-marker]:hidden">
                  {question}
                  <Plus
                    aria-hidden="true"
                    className="size-5 shrink-0 text-ink-muted transition-transform duration-300 group-open:rotate-45"
                  />
                </summary>
                <div className="max-w-2xl pb-6 text-[1.0625rem] leading-relaxed text-ink-soft motion-safe:group-open:animate-[intro-up_0.35s_var(--ease-out-soft)_both]">
                  {answer}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Credits: the openly licensed work the maps and type are built from. */}
      <section aria-labelledby="credits" className="scroll-mt-28 bg-cloud py-20 md:py-28">
        <div className="page-container">
          <SectionHeading
            id="credits"
            title="Maps and credits."
            lede="The maps and type on E-GOX are built from openly licensed work. These are the sources and their terms."
          />
          <dl className="mt-12 grid grid-cols-1 gap-x-12 md:mt-16 md:grid-cols-2">
            {credits.map(({ term, detail, icon: Icon }) => (
              <div key={term} className="border-t border-line-strong py-6">
                <dt className="flex items-center gap-4 font-semibold text-ink">
                  <Icon aria-hidden="true" className="size-5 shrink-0 text-canopy-600" />
                  {term}
                </dt>
                <dd className="mt-1 pl-9 text-[0.9375rem] leading-relaxed text-ink-soft">
                  {detail}
                </dd>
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
              className={buttonVariants({ variant: "onDark", size: "lg" })}
            >
              Open the map
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
