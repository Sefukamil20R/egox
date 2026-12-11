import type { Metadata } from "next";
import { createProjectAction } from "@/app/admin/actions";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ProjectForm } from "@/components/admin/project-forms";
import { requireAdmin } from "@/server/admin/session";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireAdmin();
  return (
    <>
      <AdminPageHeader
        back={{ href: "/admin/projects", label: "Projects" }}
        eyebrow="New record"
        title="New project"
        description="The project gets its own public page and a marker on the map as soon as it is created."
      />
      <div className="admin-container py-8 md:py-10">
        <div className="max-w-3xl rounded-panel border border-line bg-white p-5 sm:p-8">
          <ProjectForm action={createProjectAction} />
        </div>
      </div>
    </>
  );
}
