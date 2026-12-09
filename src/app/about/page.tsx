import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { IllustrativeTag } from "@/components/ui/provenance";
import { ETHIOPIA_OUTLINE } from "@/config/ethiopia";

export const metadata: Metadata = {
  title: "About E-GOX",
  description: "What E-GOX is, what its sample data represents, and how its records are kept.",
};

const sections = [
  { id: "what-it-is", title: "What E-GOX is" },
  { id: "illustrative-data", title: "Illustrative data" },
  { id: "sources", title: "Sources and credits" },
  { id: "limitations", title: "Limitations" },
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About E-GOX"
        title="What E-GOX is, stated plainly"
        lede="E-GOX explores how environmental initiatives in Ethiopia could be made easier to discover, understand and follow. This page explains what is real and what is illustrative."
      />

      <div className="page-container grid gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-8">
        <nav aria-label="On this page" className="lg:col-span-3">
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow text-ink-muted">On this page</p>
            <ol className="mt-4 space-y-2.5 border-l border-rule">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="-ml-px flex gap-3 border-l border-transparent pl-4 text-ink-soft transition-colors hover:border-moss-700 hover:text-ink"
                  >
                    <span className="font-mono text-[0.8125rem] text-ink-muted">0{index + 1}</span>
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="max-w-prose space-y-14 lg:col-span-8 lg:col-start-5">
          <section aria-labelledby="what-it-is">
            <h2 id="what-it-is" className="font-display text-display-md">
              What E-GOX is
            </h2>
            <div className="mt-5 space-y-4 text-ink-soft">
              <p>
                E-GOX (Ethiopia Green Opportunity Exchange) is a web platform that connects
                environmental projects, the places they happen and the individual trees they plant,
                into one set of records that anyone can explore.
              </p>
              <p>
                Projects, the map, tree profiles and the management dashboard all read from the same
                records, so a change made in one place appears everywhere.
              </p>
            </div>
          </section>

          <section aria-labelledby="illustrative-data">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="illustrative-data" className="font-display text-display-md">
                Illustrative data
              </h2>
              <IllustrativeTag />
            </div>
            <div className="mt-5 space-y-4 text-ink-soft">
              <p>
                Every project, tree, contributor, monitoring observation and status change in this
                platform is <strong className="text-ink">fictional sample data</strong>, created to
                show how the platform works.
              </p>
              <ul className="list-disc space-y-2 pl-5 marker:text-ochre-400">
                <li>
                  Place names are real Ethiopian localities used for orientation.{" "}
                  <strong className="text-ink">Coordinates are approximate</strong> and do not mark
                  real project sites.
                </li>
                <li>Contributor and monitor names are invented and do not refer to real people.</li>
                <li>Monitoring histories are sample timelines, not verified field observations.</li>
                <li>
                  No record has been independently verified, and none is evidence of real-world
                  environmental impact.
                </li>
                <li>
                  E-GOX is not an official, governmental or institutional platform and has no
                  connection to any registry.
                </li>
              </ul>
              <p>
                Wherever a record appears, a dashed <em>Illustrative record</em> tag links back
                here.
              </p>
            </div>
          </section>

          <section aria-labelledby="sources">
            <h2 id="sources" className="font-display text-display-md">
              Sources and credits
            </h2>
            <dl className="mt-5 divide-y divide-rule border-y border-rule">
              <div className="grid gap-1 py-4 sm:grid-cols-3 sm:gap-4">
                <dt className="pt-1 eyebrow text-ink-muted">Country outline</dt>
                <dd className="text-ink-soft sm:col-span-2">
                  <a
                    href={ETHIOPIA_OUTLINE.sourceUrl}
                    className="text-moss-700 underline underline-offset-4 hover:text-moss-800"
                  >
                    {ETHIOPIA_OUTLINE.credit}
                  </a>
                  , public domain. Simplified for display. It is shown for orientation only and is
                  not an authoritative boundary.
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-sm text-ink-muted">
              Map tile and knowledge-base sources are listed here as those features are added.
            </p>
          </section>

          <section aria-labelledby="limitations">
            <h2 id="limitations" className="font-display text-display-md">
              Limitations
            </h2>
            <ul className="mt-5 list-disc space-y-2 pl-5 text-ink-soft marker:text-ochre-400">
              <li>The sample dataset is small and covers a handful of regions.</li>
              <li>Administration uses a single shared passcode rather than individual accounts.</li>
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
