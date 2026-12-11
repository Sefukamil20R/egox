import { TreeDeciduous } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ListFilter } from "@/components/admin/list-filter";
import { SuccessNotice } from "@/components/admin/notice";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { TreeStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import { TREE_STATUS_INFO, TREE_STATUSES } from "@/domain/tree";
import { parseTreeFilters } from "@/domain/tree-filters";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import { listTrees } from "@/server/repositories/trees";

/** The dashboard sees drafts as well as published records. */
const ALL = { includeDrafts: true };

export const metadata: Metadata = { title: "Trees" };

export default async function AdminTreesPage({ searchParams }: PageProps<"/admin/trees">) {
  await requireAdmin();
  const query = await searchParams;
  const deleted = query.deleted === "1";
  const filters = parseTreeFilters(query);
  const db = await getDb();
  const [trees, total] = await Promise.all([
    listTrees(db, { query: filters.query, status: filters.status }, ALL),
    listTrees(db, {}, ALL).then((all) => all.length),
  ]);
  const filtered = Boolean(filters.query || filters.status);

  return (
    <>
      <AdminPageHeader
        title="Trees"
        description="Record monitoring visits, correct statuses and keep tree details current. Each tree's public profile and QR code update straight away."
        actions={
          <Button asChild>
            <Link href="/admin/trees/new">
              <TreeDeciduous aria-hidden="true" />
              Register a tree
            </Link>
          </Button>
        }
      >
        {deleted ? <SuccessNotice>The tree was deleted.</SuccessNotice> : null}
        <ListFilter
          action="/admin/trees"
          label="Filter trees"
          placeholder="Search by ID, species, place or project"
          query={filters.query}
          status={filters.status}
          statuses={TREE_STATUSES.map((s) => ({ value: s, label: TREE_STATUS_INFO[s].label }))}
        />
      </AdminPageHeader>

      <div className="admin-container py-8">
        <p className="mb-4 text-sm text-ink-muted" aria-live="polite">
          {filtered ? `${trees.length} of ${total} trees` : `${total} trees`}
        </p>
        {trees.length === 0 ? (
          <p className="rounded-panel border border-dashed border-line-strong bg-white px-5 py-10 text-center text-sm text-ink-soft">
            No trees match these filters.
          </p>
        ) : (
          <div className="overflow-hidden rounded-panel border border-line bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Trees</caption>
              <thead className="hidden border-b border-line bg-cloud/60 text-[0.8125rem] text-ink-muted md:table-header-group">
                <tr>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Tree
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Project
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Last visit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {trees.map((tree) => (
                  <tr
                    key={tree.publicId}
                    className="row-accent relative flex flex-col gap-2 px-5 py-4 transition-colors focus-within:bg-cloud/60 hover:bg-cloud/60 md:table-row md:p-0"
                  >
                    <th scope="row" className="font-normal md:px-5 md:py-4">
                      <Link
                        href={`/admin/trees/${tree.publicId}`}
                        className="font-semibold text-ink italic after:absolute after:inset-0 hover:underline focus-visible:outline-none"
                      >
                        {tree.species}
                      </Link>
                      {!tree.published && (
                        <span className="ml-2 inline-flex h-5 items-center rounded-full bg-cloud-strong px-2 align-middle text-[0.6875rem] font-semibold text-ink-soft">
                          Draft
                        </span>
                      )}
                      <span className="mt-0.5 block text-[0.8125rem] text-ink-muted">
                        <span className="font-mono">{tree.publicId}</span> · {tree.locality},{" "}
                        {tree.region}
                      </span>
                    </th>
                    <td className="md:px-5 md:py-4">
                      <TreeStatusBadge status={tree.status} size="sm" />
                    </td>
                    <td className="text-[0.8125rem] text-ink-soft md:px-5 md:py-4">
                      {tree.project?.name ?? "No project"}
                    </td>
                    <td className="text-[0.8125rem] text-ink-muted tabular-nums md:px-5 md:py-4">
                      <span className="md:hidden">Last visit: </span>
                      {tree.lastObservedOn ? formatCalendarDate(tree.lastObservedOn) : "None yet"}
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
