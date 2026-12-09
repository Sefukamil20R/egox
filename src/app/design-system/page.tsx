import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Wordmark } from "@/components/brand/logo";
import { EthiopiaOutline } from "@/components/geo/ethiopia-outline";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { CategoryLabel } from "@/components/ui/category-label";
import { DataList } from "@/components/ui/data-list";
import { Notice } from "@/components/ui/notice";
import { ApproxCoordinates, FictionalName, IllustrativeTag } from "@/components/ui/provenance";
import { ProjectStatusBadge, TreeStatusBadge } from "@/components/ui/status-badge";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/domain/project";
import { TREE_STATUSES } from "@/domain/tree";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const swatches = [
  ["paper", "Page"],
  ["paper-raised", "Panels"],
  ["paper-sunken", "Wells"],
  ["ink", "Text"],
  ["ink-soft", "Secondary text"],
  ["ink-muted", "Meta text"],
  ["rule", "Hairline"],
  ["control", "Control border"],
  ["moss-700", "Accent"],
  ["moss-50", "Accent tint"],
  ["ochre-400", "Highlight"],
  ["lake-700", "Completed / establishing"],
  ["ochre-800", "Paused / attention"],
  ["clay-700", "Lost / error"],
  ["slate-700", "Planned / planted"],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-rule py-12">
      <h2 className="eyebrow text-moss-700">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Development-only reference of tokens and components. 404 in production. */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <>
      <PageHeader
        eyebrow="Development only"
        title="E-GOX design system"
        lede="Tokens and components as they render in the product. Every colour pairing used for text is contrast-tested."
      />
      <div className="page-container">
        <Section title="Brand">
          <Wordmark withDescriptor />
        </Section>

        <Section title="Colour">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {swatches.map(([token, use]) => (
              <li
                key={token}
                className="overflow-hidden rounded-panel border border-rule bg-paper-raised"
              >
                <div className="h-16" style={{ backgroundColor: `var(--color-${token})` }} />
                <div className="px-3 py-2.5">
                  <p className="font-mono text-[0.8125rem]">{token}</p>
                  <p className="text-sm text-ink-muted">{use}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Typography">
          <div className="space-y-6">
            <p className="font-display text-display-xl">Display XL · Newsreader</p>
            <p className="font-display text-display-lg">Display large</p>
            <p className="font-display text-display-md">Display medium</p>
            <p className="text-lede text-ink-soft">
              Lede · Hanken Grotesk 19px for introductions and summaries.
            </p>
            <p className="max-w-prose">
              Body · 16px, 1.6 line height. Interface and reading text use Hanken Grotesk;
              identifiers, coordinates and dates use IBM Plex Mono, like the labels on a specimen
              tag.
            </p>
            <p className="eyebrow text-ink-muted">Eyebrow · IBM Plex Mono 12px uppercase</p>
            <p className="font-mono text-[0.9375rem]">EGX-T-W4NZ2A · 6.60° N, 38.42° E</p>
          </div>
        </Section>

        <Section title="Buttons">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="quiet">Quiet link-style</Button>
            <Button size="lg">Large primary</Button>
            <Button disabled>Disabled</Button>
          </div>
        </Section>

        <Section title="Status">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {PROJECT_STATUSES.map((s) => (
                <ProjectStatusBadge key={s} status={s} />
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {TREE_STATUSES.map((s) => (
                <TreeStatusBadge key={s} status={s} />
              ))}
            </div>
          </div>
        </Section>

        <Section title="Categories">
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {PROJECT_CATEGORIES.map((c) => (
              <CategoryLabel key={c} category={c} />
            ))}
          </div>
        </Section>

        <Section title="Provenance">
          <div className="flex flex-wrap items-center gap-6">
            <IllustrativeTag />
            <ApproxCoordinates value={{ latitude: 6.602, longitude: 38.418 }} />
            <FictionalName name="Wanza Grove Youth Circle" />
          </div>
        </Section>

        <Section title="Specimen data list">
          <DataList
            columns={3}
            items={[
              { term: "Public ID", detail: <span className="font-mono">EGX-T-W4NZ2A</span> },
              { term: "Species", detail: <em>Cordia africana</em> },
              { term: "Planted", detail: "28 Jun 2024" },
              {
                term: "Location",
                detail: <ApproxCoordinates value={{ latitude: 6.602, longitude: 38.418 }} />,
              },
              { term: "Contributor", detail: <FictionalName name="Wanza Grove Youth Circle" /> },
              { term: "Status", detail: <TreeStatusBadge status="healthy" /> },
            ]}
          />
        </Section>

        <Section title="Notices">
          <div className="grid gap-3 md:grid-cols-3">
            <Notice title="Retrieval-only mode">
              Answers show source passages without AI generation.
            </Notice>
            <Notice tone="caution" title="Base URL is the development default">
              Phones cannot open localhost.
            </Notice>
            <Notice tone="critical" title="Could not save the project" role="alert">
              Latitude must be within Ethiopia.
            </Notice>
          </div>
        </Section>

        <Section title="Outline">
          <EthiopiaOutline className="max-w-md" />
        </Section>
      </div>
    </>
  );
}
