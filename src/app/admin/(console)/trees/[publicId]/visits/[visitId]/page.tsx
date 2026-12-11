import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteVisitAction, updateVisitAction } from "@/app/admin/actions";
import { ConfirmAction } from "@/components/admin/confirm-action";
import { AdminPageHeader } from "@/components/admin/page-header";
import { VisitForm } from "@/components/admin/tree-forms";
import { formatCalendarDate, todayCalendarDate } from "@/domain/calendar-date";
import { treePublicIdSchema } from "@/domain/schemas";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import { getTreeProfile } from "@/server/repositories/trees";

/** The dashboard sees drafts as well as published records. */
const ALL = { includeDrafts: true };

export const metadata: Metadata = { title: "Edit visit" };

export default async function EditVisitPage({
  params,
}: PageProps<"/admin/trees/[publicId]/visits/[visitId]">) {
  await requireAdmin();
  const { publicId, visitId } = await params;
  if (!treePublicIdSchema.safeParse(publicId).success) notFound();
  const tree = await getTreeProfile(await getDb(), publicId, ALL);
  const visit = tree?.events.find((e) => e.id === visitId);
  if (!tree || !visit) notFound();

  return (
    <>
      <AdminPageHeader
        back={{
          href: `/admin/trees/${tree.publicId}`,
          label: `${tree.species} (${tree.publicId})`,
        }}
        eyebrow="Monitoring visit"
        title={`Visit on ${formatCalendarDate(visit.observedOn)}`}
        description="Corrections to a visit are recorded in the tree's history. If the visit is the most recent information, its condition becomes the tree's status."
      />
      <div className="admin-container py-8 md:py-10">
        <div className="max-w-2xl rounded-panel border border-line bg-white p-5 sm:p-7">
          <VisitForm
            action={updateVisitAction.bind(null, tree.publicId, visit.id)}
            visit={visit}
            plantedOn={tree.plantedOn}
            today={todayCalendarDate()}
            cancelHref={`/admin/trees/${tree.publicId}#history`}
          />
        </div>
        <div className="mt-6 flex max-w-2xl flex-col gap-3 rounded-panel border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <h2 className="font-semibold text-ink">Delete this visit</h2>
            <p className="mt-1 text-sm text-ink-soft">
              For a visit recorded in error. The tree&apos;s status is recalculated without it.
            </p>
          </div>
          <ConfirmAction
            action={deleteVisitAction.bind(null, tree.publicId, visit.id)}
            trigger="Delete visit"
            title={`Delete the visit of ${formatCalendarDate(visit.observedOn)}?`}
            description={
              <p>
                The visit is removed from this tree&apos;s history and public profile. If it was the
                most recent information, the status falls back to the latest remaining visit or
                correction. This cannot be undone.
              </p>
            }
            confirmLabel="Delete visit"
          />
        </div>
      </div>
    </>
  );
}
