import { FolderPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ListFilter } from "@/components/admin/list-filter";
import { SuccessNotice } from "@/components/admin/notice";
import { AdminPageHeader } from "@/components/admin/page-header";
import { formatInstant } from "@/components/admin/status-label";
import { Button } from "@/components/ui/button";
import { ProjectStatusBadge } from "@/components/ui/status-badge";
import { PROJECT_CATEGORY_INFO, PROJECT_STATUS_INFO, PROJECT_STATUSES } from "@/domain/project";
import { parseProjectFilters } from "@/domain/project-filters";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import { listProjects } from "@/server/repositories/projects";

/** The dashboard sees drafts as well as published records. */
const ALL = { includeDrafts: true };

export const metadata: Metadata = { title: "Projects" };

export default async function AdminProjectsPage({ searchParams }: PageProps<"/admin/projects">) {
  await requireAdmin();
  const query = await searchParams;
  const deleted = query.deleted === "1";
  const filters = parseProjectFilters(query);
  const db = await getDb();
  const [projects, total] = await Promise.all([
    listProjects(db, { query: filters.query, status: filters.status }, ALL),
    listProjects(db, {}, ALL).then((all) => all.length),
  ]);
  const filtered = Boolean(filters.query || filters.status);

  return (
    <>
      <AdminPageHeader
        title="Projects"
        description="Edit project details and move projects through their lifecycle. Changes appear on the public site and map straight away."
        actions={
          <Button asChild>
            <Link href="/admin/projects/new">
              <FolderPlus aria-hidden="true" />
              New project
            </Link>
          </Button>
        }
      >
        {deleted ? (
          <SuccessNotice>
            The project was deleted. Any trees it had were kept and are no longer part of a project.
          </SuccessNotice>
        ) : null}
        <ListFilter
          action="/admin/projects"
          label="Filter projects"
          placeholder="Search by name, place or region"
          query={filters.query}
          status={filters.status}
          statuses={PROJECT_STATUSES.map((s) => ({
            value: s,
            label: PROJECT_STATUS_INFO[s].label,
          }))}
        />
      </AdminPageHeader>

      <div className="admin-container py-8">
        <p className="mb-4 text-sm text-ink-muted" aria-live="polite">
          {filtered ? `${projects.length} of ${total} projects` : `${total} projects`}
        </p>
        {projects.length === 0 ? (
          <p className="rounded-panel border border-dashed border-line-strong bg-white px-5 py-10 text-center text-sm text-ink-soft">
            No projects match these filters.
          </p>
        ) : (
          <div className="overflow-hidden rounded-panel border border-line bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Projects</caption>
              <thead className="hidden border-b border-line bg-cloud/60 text-[0.8125rem] text-ink-muted md:table-header-group">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Project
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    Trees
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Last updated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {projects.map((project) => (
                  <tr
                    key={project.slug}
                    className="row-accent relative flex flex-col gap-2 px-5 py-4 transition-colors focus-within:bg-cloud/60 hover:bg-cloud/60 md:table-row md:p-0"
                  >
                    <th scope="row" className="font-normal md:px-5 md:py-4">
                      <Link
                        href={`/admin/projects/${project.slug}`}
                        className="font-semibold text-ink after:absolute after:inset-0 hover:underline focus-visible:outline-none"
                      >
                        {project.name}
                      </Link>
                      {!project.published && (
                        <span className="ml-2 inline-flex h-5 items-center rounded-full bg-cloud-strong px-2 align-middle text-[0.6875rem] font-semibold text-ink-soft">
                          Draft
                        </span>
                      )}
                      <span className="mt-0.5 block text-[0.8125rem] text-ink-muted">
                        {PROJECT_CATEGORY_INFO[project.category].label} · {project.locality},{" "}
                        {project.region}
                      </span>
                    </th>
                    <td className="md:px-5 md:py-4">
                      <ProjectStatusBadge status={project.status} size="sm" />
                    </td>
                    <td className="text-ink-soft tabular-nums md:px-5 md:py-4 md:text-right">
                      <span className="md:hidden">Trees: </span>
                      {project.treeCount}
                    </td>
                    <td className="text-[0.8125rem] text-ink-muted md:px-5 md:py-4">
                      <span className="md:hidden">Updated </span>
                      {formatInstant(project.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
