import { ExternalLink, Printer } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  correctTreeStatusAction,
  treeVisibilityAction,
  deleteTreeAction,
  recordVisitAction,
  updateTreeAction,
} from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { SuccessNotice } from "@/components/admin/notice";
import { VisibilityForm } from "@/components/admin/visibility-form";
import { AdminPageHeader, AdminSection } from "@/components/admin/page-header";
import { TreeCorrectionForm, TreeForm, VisitForm } from "@/components/admin/tree-forms";
import { TreeHistory } from "@/components/admin/tree-history";
import { Button } from "@/components/ui/button";
import { TreeStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate, todayCalendarDate } from "@/domain/calendar-date";
import { treeRecordHistory } from "@/domain/record-history";
import { treePublicIdSchema } from "@/domain/schemas";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import { listProjects } from "@/server/repositories/projects";
import { treeStatusBasis } from "@/server/repositories/record-writes";
import { listRecordEdits, listStatusChanges } from "@/server/repositories/status-changes";
import { getTreeProfile } from "@/server/repositories/trees";

/** The dashboard sees drafts as well as published records. */
const ALL = { includeDrafts: true };

async function load(publicId: string) {
  if (!treePublicIdSchema.safeParse(publicId).success) return null;
  return getTreeProfile(await getDb(), publicId, ALL);
}

export async function generateMetadata({
  params,
}: PageProps<"/admin/trees/[publicId]">): Promise<Metadata> {
  await requireAdmin();
  const tree = await load((await params).publicId);
  return { title: tree ? `${tree.species} (${tree.publicId})` : "Tree" };
}

export default async function AdminTreePage({
  params,
  searchParams,
}: PageProps<"/admin/trees/[publicId]">) {
  await requireAdmin();
  const tree = await load((await params).publicId);
  if (!tree) notFound();
  const query = await searchParams;
  const created = query.created === "1";
  const visitDeleted = query["visit-deleted"] === "1";
  const db = await getDb();
  const record = { type: "tree" as const, id: tree.id };
  const [changes, edits, projects] = await Promise.all([
    listStatusChanges(db, record),
    listRecordEdits(db, record),
    listProjects(db, {}, ALL),
  ]);
  const today = todayCalendarDate();
  const basis = await treeStatusBasis(db, tree);
  const history = treeRecordHistory(tree.events, changes, edits);
  const projectIsDraft =
    tree.projectId !== null && projects.some((p) => p.id === tree.projectId && !p.published);

  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/trees", label: "Trees" }}
        eyebrow={<span className="font-mono tracking-normal normal-case">{tree.publicId}</span>}
        title={<i>{tree.species}</i>}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <TreeStatusBadge status={tree.status} size="sm" />
            {tree.locality}, {tree.region}
            {tree.project ? (
              <Link
                href={`/admin/projects/${tree.project.slug}`}
                className="font-medium text-canopy-600 underline-offset-4 hover:underline"
              >
                {tree.project.name}
              </Link>
            ) : null}
          </span>
        }
        actions={
          <>
            {tree.published && !projectIsDraft ? (
              <Button asChild variant="outline">
                <Link href={`/trees/${tree.publicId}`} target="_blank">
                  Public profile
                  <ExternalLink aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <span className="inline-flex h-11 items-center rounded-full bg-cloud px-4 text-sm font-semibold text-ink-soft">
                Draft: not on the public site
              </span>
            )}
            <Button asChild variant="outline">
              <Link href={`/trees/${tree.publicId}/tag`} target="_blank">
                <Printer aria-hidden="true" />
                QR tag
              </Link>
            </Button>
          </>
        }
      >
        {created ? (
          <SuccessNotice>
            {tree.published
              ? `Tree ${tree.publicId} was registered. Its public profile and QR code are ready.`
              : `Tree ${tree.publicId} was saved as a draft. Publish it when the record is ready.`}
          </SuccessNotice>
        ) : null}
        {visitDeleted ? (
          <SuccessNotice>
            The visit was deleted and the tree&apos;s status was recalculated from the remaining
            information.
          </SuccessNotice>
        ) : null}
      </AdminPageHeader>

      <div className="admin-container flex flex-col gap-12 py-8 md:py-10">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <AdminSection
              id="visit"
              title="Record a visit"
              description={`Planted ${formatCalendarDate(tree.plantedOn)}. ${tree.events.length} ${tree.events.length === 1 ? "visit" : "visits"} recorded.`}
            >
              <div className="rounded-panel border border-line bg-white p-5 sm:p-7">
                <VisitForm
                  action={recordVisitAction.bind(null, tree.publicId)}
                  plantedOn={tree.plantedOn}
                  today={today}
                />
              </div>
            </AdminSection>
          </div>
          <div className="flex flex-col gap-10 lg:col-span-5">
            <AdminSection id="visibility" title="Visibility">
              <div className="rounded-panel border border-line bg-white p-5 sm:p-6">
                <VisibilityForm
                  action={treeVisibilityAction.bind(null, tree.publicId)}
                  published={tree.published}
                  kind="tree"
                  hiddenByProject={projectIsDraft}
                />
              </div>
            </AdminSection>
            <AdminSection id="status" title="Status">
              <div className="flex flex-col gap-6 rounded-panel border border-line bg-white p-5 sm:p-6">
                <div className="flex flex-col items-start gap-2">
                  <TreeStatusBadge status={tree.status} />
                  <p className="text-sm leading-relaxed text-ink-soft">
                    {basis.kind === "visit"
                      ? `Set by the visit on ${formatCalendarDate(basis.date)}, the most recent information.`
                      : basis.kind === "correction"
                        ? `Set by a status correction on ${formatCalendarDate(basis.date)}, the most recent information.`
                        : "As registered. No visit or correction has been recorded since."}
                  </p>
                </div>
                <div className="border-t border-line pt-5">
                  <p className="mb-4 text-[0.8125rem] leading-relaxed text-ink-muted">
                    Correct the status only when no visit explains the change, for example a
                    reported loss. Otherwise, record a visit.
                  </p>
                  <TreeCorrectionForm
                    action={correctTreeStatusAction.bind(null, tree.publicId)}
                    tree={tree}
                  />
                </div>
              </div>
            </AdminSection>
          </div>
        </div>

        <AdminSection
          id="details"
          title="Details"
          description="The tree ID and its QR code never change."
        >
          <div className="rounded-panel border border-line bg-white p-5 sm:p-7 lg:p-8">
            <TreeForm
              action={updateTreeAction.bind(null, tree.publicId)}
              tree={tree}
              projects={projects.map((p) => ({ id: p.id, name: p.name }))}
              today={today}
            />
          </div>
        </AdminSection>

        <AdminSection
          id="history"
          title="History"
          description="Visits, registration, status corrections and edits, newest first."
        >
          <TreeHistory entries={history} publicId={tree.publicId} />
        </AdminSection>

        <div className="max-w-xl">
          <AdminSection
            id="delete"
            title="Delete tree"
            description="Removes the tree's profile, visits and history."
          >
            <ConfirmAction
              action={deleteTreeAction.bind(null, tree.publicId)}
              hidden={{ revision: tree.updatedAt }}
              trigger="Delete tree"
              title={`Delete ${tree.publicId}?`}
              description={
                <>
                  <p>
                    {tree.species}, its {tree.events.length}{" "}
                    {tree.events.length === 1 ? "visit" : "visits"} and its history are removed.
                    This cannot be undone.
                  </p>
                  <p>
                    Printed QR tags for {tree.publicId} will open a “tree not found” page instead of
                    a profile.
                  </p>
                </>
              }
              confirmLabel="Delete tree"
            />
          </AdminSection>
        </div>
      </div>
    </>
  );
}
