import { ChevronRight, Map as MapIcon } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ProjectLocator } from "@/components/geo/project-locator";
import { ProjectCard } from "@/components/projects/project-card";
import { TreeRegister } from "@/components/projects/tree-register";
import { CategoryLabel } from "@/components/ui/category-label";
import { ArrowLink } from "@/components/ui/arrow-link";
import { Coordinates } from "@/components/ui/provenance";
import { ProjectStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate, todayCalendarDate } from "@/domain/calendar-date";
import { directoryHref } from "@/domain/directory-view";
import { PROJECT_SLUG_PATTERN } from "@/domain/identifiers";
import { PROJECT_CATEGORY_INFO, PROJECT_STATUS_INFO, type ProjectStatus } from "@/domain/project";
import { emptyTreeRegisterMessage, projectTimeline } from "@/domain/project-copy";
import { projectFiltersToQueryString } from "@/domain/project-filters";
import { rankRelatedProjects } from "@/domain/related-projects";
import { getDb } from "@/server/db";
import { getProjectBySlug, listProjects } from "@/server/repositories/projects";
import { listStatusChanges } from "@/server/repositories/status-changes";
import { listTreesForProject } from "@/server/repositories/trees";

/** One lookup per request, shared by generateMetadata and the page. */
const findProject = cache(async (slug: string) => {
  if (!PROJECT_SLUG_PATTERN.test(slug)) return null;
  return getProjectBySlug(await getDb(), slug);
});

export async function generateMetadata({
  params,
}: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const project = await findProject((await params).slug);
  if (!project) return { title: "Project not found" };
  return { title: project.name, description: project.summary };
}

function statusLabel(status: string) {
  return PROJECT_STATUS_INFO[status as ProjectStatus]?.label ?? status;
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const project = await findProject((await params).slug);
  if (!project) notFound();

  const db = await getDb();
  const [trees, changes, allProjects] = await Promise.all([
    listTreesForProject(db, project.id),
    listStatusChanges(db, { type: "project", id: project.id }),
    listProjects(db),
  ]);
  const related = rankRelatedProjects(project, allProjects);
  const today = todayCalendarDate();
  const paragraphs = project.description.split(/\n{2,}/);

  // Status history, newest first: recorded changes and the project's start.
  const history = [
    ...changes.map((change) => ({
      key: change.id,
      date: change.changedAt.slice(0, 10),
      title: change.fromStatus
        ? `${statusLabel(change.fromStatus)} → ${statusLabel(change.toStatus)}`
        : `Recorded as ${statusLabel(change.toStatus)}`,
      note: change.note,
    })),
    ...(project.startDate && project.startDate <= today
      ? [
          {
            key: "start",
            date: project.startDate,
            title: "Work started",
            note: null,
          },
        ]
      : []),
  ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const glance = [
    { term: "Region", value: project.region },
    { term: "Locality", value: project.locality },
    ...projectTimeline(project, today).map(({ term, value }) => ({ term, value })),
    { term: "Trees recorded", value: trees.length > 0 ? String(trees.length) : "None" },
  ];

  return (
    <>
      <header className="on-dark relative overflow-hidden canopy-backdrop text-white">
        <div className="page-container grid grid-cols-1 gap-10 pt-8 pb-12 md:pt-10 md:pb-16 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="animate-rise lg:col-span-7">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-sm text-mint">
                <li>
                  <Link href="/projects" className="transition-colors hover:text-white">
                    Projects
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5" />
                </li>
                <li aria-current="page" className="text-white/90">
                  {project.name}
                </li>
              </ol>
            </nav>
            <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 md:mt-14">
              <ProjectStatusBadge status={project.status} surface="dark" />
              <CategoryLabel category={project.category} className="text-mint" />
            </div>
            <h1 className="mt-5 font-display text-display-xl font-semibold text-white">
              {project.name}
            </h1>
            <p className="mt-6 max-w-2xl text-lede text-mint">{project.summary}</p>
          </div>
          <figure className="animate-rise [animation-delay:120ms] lg:col-span-5 lg:mt-[4.75rem]">
            <div className="overflow-hidden rounded-card border border-white/[0.08]">
              <ProjectLocator
                location={project}
                status={project.status}
                zoom={2.2}
                labelSize={0.6}
                className="aspect-[4/3]"
              />
            </div>
            <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-mint">
              <span>
                {project.locality}, {project.region}
              </span>
              <Coordinates value={project} className="shrink-0 text-mint-muted" />
            </figcaption>
          </figure>
        </div>
        <div className="border-t border-white/[0.08]">
          <dl className="page-container grid grid-cols-2 gap-px md:grid-cols-4">
            {glance.slice(0, 4).map(({ term, value }) => (
              <div key={term} className="py-5 md:py-6">
                <dt className="kicker text-mint-muted">{term}</dt>
                <dd className="mt-1.5 font-display text-lg font-medium text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="page-container grid grid-cols-1 gap-14 py-14 md:py-20 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 space-y-16 lg:col-span-8">
          <section aria-labelledby="about-project">
            <p className="eyebrow text-lime-ink">Overview</p>
            <h2 id="about-project" className="mt-4 font-display text-display-md font-semibold">
              About this project
            </h2>
            <div className="mt-5 max-w-prose space-y-4 text-[1.0625rem] leading-relaxed text-ink-soft">
              {paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>

          <section aria-labelledby="status-heading">
            <p className="eyebrow text-lime-ink">Progress</p>
            <h2 id="status-heading" className="mt-4 font-display text-display-md font-semibold">
              Status
            </h2>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-cloud p-4">
              <ProjectStatusBadge status={project.status} />
              <p className="flex-1 text-[0.9375rem] text-ink-soft">
                {PROJECT_STATUS_INFO[project.status].description}
              </p>
            </div>
            {history.length > 0 ? (
              <ol className="mt-7 ml-1.5 border-l border-line-strong pl-7">
                {history.map((entry, index) => (
                  <li key={entry.key} className="relative pb-7 last:pb-0">
                    <span
                      aria-hidden="true"
                      className={
                        index === 0
                          ? "absolute top-1 -left-[2.2rem] size-3 rounded-full bg-canopy-600 ring-4 ring-white"
                          : "absolute top-1 -left-[2.2rem] size-3 rounded-full bg-line-strong ring-4 ring-white"
                      }
                    />
                    <time dateTime={entry.date} className="font-mono text-xs text-ink-muted">
                      {formatCalendarDate(entry.date)}
                    </time>
                    <p className="mt-1 font-semibold text-ink">{entry.title}</p>
                    {entry.note && (
                      <p className="mt-1 max-w-prose text-[0.9375rem] text-ink-soft">
                        {entry.note}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-5 text-[0.9375rem] text-ink-soft">
                {project.startDate && project.startDate > today
                  ? `Work is scheduled to start on ${formatCalendarDate(project.startDate)}. Status changes will be listed here with their dates.`
                  : "No status changes have been recorded."}
              </p>
            )}
          </section>

          <section aria-labelledby="trees-heading">
            <p className="eyebrow text-lime-ink">Tree register</p>
            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="trees-heading" className="font-display text-display-md font-semibold">
                Trees in this project
              </h2>
              {trees.length > 0 && (
                <p className="text-sm text-ink-muted">
                  {trees.length} {trees.length === 1 ? "tree" : "trees"}
                </p>
              )}
            </div>
            {trees.length > 0 ? (
              <TreeRegister trees={trees} className="mt-6" />
            ) : (
              <p className="mt-5 rounded-2xl bg-cloud px-5 py-6 text-[0.9375rem] text-ink-soft">
                {emptyTreeRegisterMessage(project, today)}
              </p>
            )}
          </section>
        </div>

        <aside aria-label="Project facts" className="lg:col-span-4">
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-card border border-line bg-white p-6 shadow-soft">
              <p className="kicker text-ink-muted">At a glance</p>
              <dl className="mt-3 divide-y divide-line">
                {[
                  ...glance,
                  { term: "Category", value: PROJECT_CATEGORY_INFO[project.category].label },
                ].map(({ term, value }) => (
                  <div key={term} className="flex items-baseline justify-between gap-4 py-3">
                    <dt className="text-sm text-ink-muted">{term}</dt>
                    <dd className="text-right text-[0.9375rem] font-medium text-ink">{value}</dd>
                  </div>
                ))}
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-sm text-ink-muted">Coordinates</dt>
                  <dd className="text-right">
                    <Coordinates value={project} />
                  </dd>
                </div>
              </dl>
              <p className="mt-4 text-xs text-ink-muted">
                Updated {formatCalendarDate(project.updatedAt.slice(0, 10))}
              </p>
            </div>
            <Link
              href={
                directoryHref(
                  projectFiltersToQueryString({ region: project.region }),
                  "map",
                ) as Route
              }
              className="group flex items-center justify-between gap-3 rounded-card bg-canopy-900 px-6 py-5 text-white transition-colors hover:bg-canopy-800"
            >
              <span>
                <span className="block font-semibold">See it on the project map</span>
                <span className="block text-sm text-mint">Projects in {project.region}</span>
              </span>
              <MapIcon
                aria-hidden="true"
                className="size-5 text-lime transition-transform duration-200 group-hover:scale-110"
              />
            </Link>
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="bg-cloud">
          <div className="page-container py-16 md:py-24">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-lime-ink">Keep exploring</p>
                <h2
                  id="related-heading"
                  className="mt-4 font-display text-display-md font-semibold"
                >
                  Related projects
                </h2>
              </div>
              <ArrowLink href="/projects">All projects</ArrowLink>
            </div>
            <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.id} className="flex">
                  <ProjectCard project={item} className="w-full" />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
