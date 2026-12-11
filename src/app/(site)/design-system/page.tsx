import { ArrowRight, Map as MapIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { AtlasSvg } from "@/components/geo/atlas-svg";
import { Button } from "@/components/ui/button";
import { CategoryLabel } from "@/components/ui/category-label";
import { Coordinates } from "@/components/ui/provenance";
import { ProjectStatusBadge, TreeStatusBadge } from "@/components/ui/status-badge";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/domain/project";
import { TREE_STATUSES } from "@/domain/tree";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const swatches = [
  ["canopy-950", "Canopy 950 · immersive surfaces"],
  ["canopy-900", "Canopy 900 · primary actions"],
  ["canopy-600", "Canopy 600 · links, focus"],
  ["lime", "Lime · signal on dark"],
  ["lime-ink", "Lime ink · signal on light"],
  ["mint", "Mint · text on dark"],
  ["white", "White · product surfaces"],
  ["cloud", "Cloud · wells, chips"],
  ["line", "Line · separators"],
  ["ink", "Ink · text"],
  ["ink-soft", "Ink soft · secondary text"],
  ["ink-muted", "Ink muted · meta text"],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line py-14">
      <h2 className="kicker text-lime-ink">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Development-only reference of tokens and components. 404 in production. */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="page-container pt-14 pb-24">
      <p className="kicker text-ink-muted">Development only</p>
      <h1 className="mt-3 font-display text-display-xl font-semibold">E-GOX design system</h1>
      <p className="mt-4 max-w-2xl text-lede text-ink-soft">
        &ldquo;Living Atlas&rdquo;: canopy greens for immersive storytelling, crisp white for
        browsing, lime as a restrained signal. Every text pairing is contrast-tested.
      </p>

      <Section title="Brand">
        <div className="flex flex-wrap items-center gap-8">
          <Wordmark />
          <div className="rounded-2xl bg-canopy-950 p-4">
            <Wordmark tone="dark" />
          </div>
          <LogoMark className="size-14" />
          <LogoMark tone="dark" className="size-14" />
        </div>
      </Section>

      <Section title="Colour">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {swatches.map(([token, label]) => (
            <li key={token}>
              <span
                className="block h-20 rounded-2xl border border-line"
                style={{ backgroundColor: `var(--color-${token})` }}
              />
              <span className="mt-2 block text-sm text-ink-soft">{label}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Typography">
        <p className="font-display text-display-2xl font-semibold">Restoration</p>
        <p className="mt-4 font-display text-display-lg font-semibold">Bricolage Grotesque</p>
        <p className="mt-4 max-w-xl text-lede text-ink-soft">
          Geist for interface and reading text, with a calm rhythm and generous line height.
        </p>
        <p className="mt-3 font-mono text-sm text-ink-muted">Geist Mono · EGX-T-W4NZ2A · 6.60° N</p>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">
            Primary <ArrowRight aria-hidden="true" />
          </Button>
          <Button variant="outline" size="lg">
            Outline
          </Button>
          <Button variant="secondary" size="lg">
            Secondary
          </Button>
          <Button variant="ghost" size="lg">
            Ghost
          </Button>
          <Button variant="link">Text link</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 rounded-card bg-canopy-950 p-5">
          <Button variant="signal" size="lg">
            <MapIcon aria-hidden="true" /> Signal
          </Button>
          <Button variant="onDark" size="lg">
            On dark
          </Button>
        </div>
      </Section>

      <Section title="Status and categories">
        <div className="flex flex-wrap gap-2">
          {PROJECT_STATUSES.map((status) => (
            <ProjectStatusBadge key={status} status={status} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {TREE_STATUSES.map((status) => (
            <TreeStatusBadge key={status} status={status} />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 rounded-2xl bg-canopy-950 p-4">
          {PROJECT_STATUSES.map((status) => (
            <ProjectStatusBadge key={status} status={status} surface="dark" />
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {PROJECT_CATEGORIES.map((category) => (
            <CategoryLabel key={category} category={category} />
          ))}
        </div>
        <p className="mt-4">
          <Coordinates value={{ latitude: 6.602, longitude: 38.418 }} />
        </p>
      </Section>

      <Section title="Atlas">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-card bg-canopy-950 p-8">
            <AtlasSvg tone="dark" />
          </div>
          <div className="rounded-card bg-cloud p-8">
            <AtlasSvg tone="light" />
          </div>
        </div>
      </Section>
    </div>
  );
}
