import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { EthiopiaOutline, OutlineLegend } from "@/components/geo/ethiopia-outline";
import { buttonClasses } from "@/components/ui/button";
import { IllustrativeTag } from "@/components/ui/provenance";
import { getDb } from "@/server/db";
import { listProjects } from "@/server/repositories/projects";

/**
 * Phase 2: hero and shell foundation. The full landing page (featured
 * projects, assistant and tree sections) is built in Phase 3.
 */
export default async function HomePage() {
  const projects = await listProjects(await getDb());
  const regions = new Set(projects.map((p) => p.region));

  return (
    <section className="border-b border-rule survey-grid">
      <div className="page-container grid items-center gap-12 py-14 md:py-20 lg:grid-cols-12 lg:gap-8 lg:py-24">
        <div className="lg:col-span-6">
          <p className="eyebrow text-moss-700">Ethiopia Green Opportunity Exchange</p>
          <h1 className="mt-5 font-display text-display-xl text-ink">
            Environmental action you can <em className="text-moss-700">see</em>, understand and{" "}
            <em className="text-moss-700">follow</em>.
          </h1>
          <p className="mt-6 max-w-xl text-lede text-ink-soft">
            Discover environmental initiatives across Ethiopia, explore where they take place, and
            follow individual trees from planting through every monitoring visit.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/projects" className={buttonClasses({ size: "lg" })}>
              Explore projects
              <ArrowRight aria-hidden="true" />
            </Link>
            <Link href="/trees" className={buttonClasses({ variant: "secondary", size: "lg" })}>
              Follow a tree
            </Link>
          </div>
        </div>

        <figure className="lg:col-span-6">
          <div className="rounded-panel border border-rule bg-paper-raised/70 p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="eyebrow text-ink-muted">Sample projects</p>
              <IllustrativeTag label="Illustrative" />
            </div>
            <EthiopiaOutline
              className="mx-auto mt-3 max-w-[30rem]"
              points={projects.map((p) => ({
                id: p.id,
                label: `${p.name} (${p.region})`,
                latitude: p.latitude,
                longitude: p.longitude,
                status: p.status,
              }))}
            />
            <OutlineLegend className="mt-4" />
          </div>
          <figcaption className="mt-3 text-sm text-ink-muted">
            {projects.length} sample projects in {regions.size} regions. Points are approximate.
            Outline: Natural Earth (public domain).
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
