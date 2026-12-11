import { ExternalLink, TreeDeciduous } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  deleteProjectAction,
  projectStatusAction,
  projectVisibilityAction,
  removeTreeFromProjectAction,
  updateProjectAction,
} from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { VisibilityForm } from "@/components/admin/visibility-form";
import { ChangeLog } from "@/components/admin/change-log";
import { SuccessNotice } from "@/components/admin/notice";
import { AdminPageHeader, AdminSection } from "@/components/admin/page-header";
import { ProjectForm, ProjectStatusForm } from "@/components/admin/project-forms";
import { Button } from "@/components/ui/button";
import { ProjectStatusBadge, TreeStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import { PROJECT_CATEGORY_INFO } from "@/domain/project";
import { projectSlugSchema } from "@/domain/schemas";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import { getProjectBySlug } from "@/server/repositories/projects";
import { listRecordEdits, listStatusChanges } from "@/server/repositories/status-changes";
import { listTreesForProject } from "@/server/repositories/trees";

/** The dashboard sees drafts as well as published records. */
const ALL = { includeDrafts: true };

async function load(slug: string) {
  if (!projectSlugSchema.safeParse(slug).success) return null;
  return getProjectBySlug(await getDb(), slug, ALL);
}

export async function generateMetadata({
  params,
}: PageProps<"/admin/projects/[slug]">): Promise<Metadata> {
  await requireAdmin();
  const project = await load((await params).slug);
  return { title: project?.name ?? "Project" };
}

export default async function AdminProjectPage({
  params,
  searchParams,
}: PageProps<"/admin/projects/[slug]">) {
  await requireAdmin();
  const project = await load((await params).slug);
  if (!project) notFound();
  const created = (await searchParams).created === "1";
  const db = await getDb();
  const record = { type: "project" as const, id: project.id };
  const [changes, edits, trees] = await Promise.all([
    listStatusChanges(db, record),
    listRecordEdits(db, record),
    listTreesForProject(db, project.id, ALL),
  ]);

  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/projects", label: "Projects" }}
        eyebrow={PROJECT_CATEGORY_INFO[project.category].label}
        title={project.name}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <ProjectStatusBadge status={project.status} size="sm" />
            {project.locality}, {project.region}
          </span>
        }
        actions={
          project.published ? (
            <Button asChild variant="outline">
              <Link href={`/projects/${project.slug}`} target="_blank">
                View public page
                <ExternalLink aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <span className="inline-flex h-11 items-center rounded-full bg-cloud px-4 text-sm font-semibold text-ink-soft">
              Draft: not on the public site
            </span>
          )
        }
      >
        {created ? (
          <SuccessNotice>
            {project.published
              ? `${project.name} was created. Its public page and map marker are live.`
              : `${project.name} was saved as a draft. Publish it when the record is ready.`}
          </SuccessNotice>
        ) : null}
      </AdminPageHeader>

      <div className="admin-container grid grid-cols-1 gap-10 py-8 md:py-10 lg:grid-cols-12">
        <AdminSection id="details" title="Details" className="lg:col-span-7">
          <div className="rounded-panel border border-line bg-white p-5 sm:p-7">
            <ProjectForm action={updateProjectAction.bind(null, project.slug)} project={project} />
          </div>
        </AdminSection>

        <div className="flex flex-col gap-10 lg:col-span-5">
          <AdminSection id="visibility" title="Visibility">
            <div className="rounded-panel border border-line bg-white p-5 sm:p-6">
              <VisibilityForm
                action={projectVisibilityAction.bind(null, project.slug)}
                published={project.published}
                kind="project"
              />
            </div>
          </AdminSection>
          <AdminSection
            id="status"
            title="Status"
            description="Each change is added to the project's public history."
          >
            <div className="rounded-panel border border-line bg-white p-5 sm:p-6">
              <ProjectStatusForm
                action={projectStatusAction.bind(null, project.slug)}
                project={project}
              />
            </div>
          </AdminSection>

          <AdminSection
            id="trees"
            title={`Trees (${trees.length})`}
            action={
              <Link
                href={`/admin/trees/new?project=${project.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-canopy-600 underline-offset-4 hover:underline"
              >
                <TreeDeciduous aria-hidden="true" className="size-4" />
                Register a tree here
              </Link>
            }
          >
            {trees.length === 0 ? (
              <p className="text-sm text-ink-muted">No trees are registered to this project yet.</p>
            ) : (
              <ul className="divide-y divide-line rounded-panel border border-line bg-white">
                {trees.map((tree) => (
                  <li
                    key={tree.publicId}
                    className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-cloud/60"
                  >
                    <Link
                      href={`/admin/trees/${tree.publicId}`}
                      className="flex min-w-0 flex-1 flex-col rounded-md"
                    >
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-ink italic hover:underline">
                          {tree.species}
                        </span>
                        <TreeStatusBadge status={tree.status} size="sm" />
                      </span>
                      <span className="mt-0.5 font-mono text-xs text-ink-muted">
                        {tree.publicId} ·{" "}
                        {tree.lastObservedOn
                          ? `visited ${formatCalendarDate(tree.lastObservedOn)}`
                          : "not visited yet"}
                      </span>
                    </Link>
                    <ConfirmAction
                      action={removeTreeFromProjectAction.bind(null, tree.publicId, project.slug)}
                      trigger={
                        <span>
                          Remove<span className="sr-only"> {tree.publicId} from this project</span>
                        </span>
                      }
                      triggerStyle="link"
                      title={`Remove ${tree.publicId} from this project?`}
                      description={
                        <p>
                          The tree, its visits and its QR code are kept. It will no longer be listed
                          under {project.name}. You can add it to a project again from the
                          tree&apos;s details.
                        </p>
                      }
                      confirmLabel="Remove from project"
                    />
                  </li>
                ))}
              </ul>
            )}
          </AdminSection>

          <AdminSection id="history" title="History">
            <ChangeLog changes={changes} edits={edits} />
          </AdminSection>

          <AdminSection
            id="delete"
            title="Delete project"
            description="Removes the project, its public page and its map marker."
          >
            <ConfirmAction
              action={deleteProjectAction.bind(null, project.slug)}
              hidden={{ revision: project.updatedAt }}
              trigger="Delete project"
              title={`Delete ${project.name}?`}
              description={
                <>
                  <p>
                    The project page, map marker and status history are removed. This cannot be
                    undone.
                  </p>
                  <p>
                    {trees.length === 0
                      ? "No trees are registered to it."
                      : `Its ${trees.length === 1 ? "tree is" : `${trees.length} trees are`} kept, with ${trees.length === 1 ? "its" : "their"} visits and QR codes, and will no longer be part of a project.`}
                  </p>
                </>
              }
              confirmLabel="Delete project"
            />
          </AdminSection>
        </div>
      </div>
    </>
  );
}
