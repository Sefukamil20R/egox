import type { Metadata } from "next";
import { createTreeAction } from "@/app/admin/actions";
import { AdminPageHeader } from "@/components/admin/page-header";
import { TreeForm } from "@/components/admin/tree-forms";
import { todayCalendarDate } from "@/domain/calendar-date";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import { listProjects } from "@/server/repositories/projects";

/** The dashboard sees drafts as well as published records. */
const ALL = { includeDrafts: true };

export const metadata: Metadata = { title: "Register a tree" };

export default async function NewTreePage({ searchParams }: PageProps<"/admin/trees/new">) {
  await requireAdmin();
  const projects = await listProjects(await getDb(), {}, ALL);
  const requested = (await searchParams).project;
  const preset = projects.find((p) => p.slug === requested);

  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/trees", label: "Trees" }}
        eyebrow="New record"
        title="Register a tree"
        description="Registration gives the tree a permanent public ID, a profile page and a QR code that links to it."
      />
      <div className="admin-container py-8 md:py-10">
        <div className="max-w-3xl rounded-panel border border-line bg-white p-5 sm:p-8">
          <TreeForm
            action={createTreeAction}
            projects={projects.map((p) => ({ id: p.id, name: p.name }))}
            defaultProjectId={preset?.id}
            today={todayCalendarDate()}
          />
        </div>
      </div>
    </>
  );
}
