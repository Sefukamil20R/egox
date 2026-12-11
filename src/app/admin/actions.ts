"use server";
/**
 * Server actions behind every dashboard form. Each one calls `requireAdmin()`
 * before reading its input, so a request without a valid session is redirected
 * to sign-in and changes nothing (tested in tests/admin-actions.test.ts).
 * Identifiers passed with `.bind` are re-validated here like any other input.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formFields } from "@/domain/form-data";
import { projectSlugSchema, treePublicIdSchema } from "@/domain/schemas";
import {
  changeProjectStatus,
  correctTree,
  detachTree,
  type Fields,
  recordVisit,
  removeProject,
  removeTree,
  removeVisit,
  saveNewProject,
  saveNewTree,
  saveProject,
  saveProjectVisibility,
  type SaveResult,
  saveTree,
  saveTreeVisibility,
  saveVisit,
} from "@/server/admin/records";
import { requireAdmin } from "@/server/admin/session";
import { getDb } from "@/server/db";
import type { AdminFormState } from "./form-state";

const NOT_FOUND = "This record could not be found. It may have been opened from an old link.";

function toState(result: SaveResult<unknown>, fields: Fields): AdminFormState {
  const nonce = Date.now();
  if (result.ok) return { status: "ok", nonce, message: result.message };
  const { revision: _revision, ...values } = fields;
  return {
    status: "error",
    nonce,
    message: result.message,
    errors: result.errors,
    values,
    stale: result.stale,
  };
}

function missing(fields: Fields): AdminFormState {
  return { status: "error", nonce: Date.now(), message: NOT_FOUND, errors: {}, values: fields };
}

/** Every page shows current data after a change: public pages, map data and the dashboard. */
function refreshEverywhere() {
  revalidatePath("/", "layout");
}

async function run(
  formData: FormData,
  save: (fields: Fields) => Promise<SaveResult<unknown>>,
): Promise<AdminFormState> {
  const fields = formFields(formData);
  const result = await save(fields);
  if (result.ok) refreshEverywhere();
  return toState(result, fields);
}

export async function createProjectAction(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const fields = formFields(formData);
  const result = await saveNewProject(await getDb(), fields);
  if (!result.ok) return toState(result, fields);
  refreshEverywhere();
  redirect(`/admin/projects/${result.value}?created=1`);
}

export async function updateProjectAction(
  slug: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = projectSlugSchema.safeParse(slug);
  if (!parsed.success) return missing(formFields(formData));
  return run(formData, async (fields) => saveProject(await getDb(), parsed.data, fields));
}

export async function projectStatusAction(
  slug: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = projectSlugSchema.safeParse(slug);
  if (!parsed.success) return missing(formFields(formData));
  return run(formData, async (fields) => changeProjectStatus(await getDb(), parsed.data, fields));
}

export async function createTreeAction(
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const fields = formFields(formData);
  const result = await saveNewTree(await getDb(), fields);
  if (!result.ok) return toState(result, fields);
  refreshEverywhere();
  redirect(`/admin/trees/${result.value}?created=1`);
}

export async function updateTreeAction(
  publicId: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = treePublicIdSchema.safeParse(publicId);
  if (!parsed.success) return missing(formFields(formData));
  return run(formData, async (fields) => saveTree(await getDb(), parsed.data, fields));
}

export async function correctTreeStatusAction(
  publicId: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = treePublicIdSchema.safeParse(publicId);
  if (!parsed.success) return missing(formFields(formData));
  return run(formData, async (fields) => correctTree(await getDb(), parsed.data, fields));
}

export async function recordVisitAction(
  publicId: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = treePublicIdSchema.safeParse(publicId);
  if (!parsed.success) return missing(formFields(formData));
  return run(formData, async (fields) => recordVisit(await getDb(), parsed.data, fields));
}

export async function updateVisitAction(
  publicId: string,
  visitId: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = treePublicIdSchema.safeParse(publicId);
  if (!parsed.success || typeof visitId !== "string" || visitId.length > 64) {
    return missing(formFields(formData));
  }
  return run(formData, async (fields) => saveVisit(await getDb(), parsed.data, visitId, fields));
}

/* ---------------------------------------------------------------- Deletion */

const VISIT_ID_MAX = 64;

export async function deleteProjectAction(
  slug: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = projectSlugSchema.safeParse(slug);
  const fields = formFields(formData);
  if (!parsed.success) return missing(fields);
  const result = await removeProject(await getDb(), parsed.data, fields);
  if (!result.ok) return toState(result, fields);
  refreshEverywhere();
  redirect("/admin/projects?deleted=1");
}

export async function deleteTreeAction(
  publicId: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = treePublicIdSchema.safeParse(publicId);
  const fields = formFields(formData);
  if (!parsed.success) return missing(fields);
  const result = await removeTree(await getDb(), parsed.data, fields);
  if (!result.ok) return toState(result, fields);
  refreshEverywhere();
  redirect("/admin/trees?deleted=1");
}

export async function removeTreeFromProjectAction(
  publicId: string,
  projectSlug: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const tree = treePublicIdSchema.safeParse(publicId);
  const project = projectSlugSchema.safeParse(projectSlug);
  if (!tree.success || !project.success) return missing(formFields(formData));
  return run(formData, async () => detachTree(await getDb(), tree.data, project.data));
}

export async function deleteVisitAction(
  publicId: string,
  visitId: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = treePublicIdSchema.safeParse(publicId);
  const fields = formFields(formData);
  if (!parsed.success || typeof visitId !== "string" || visitId.length > VISIT_ID_MAX) {
    return missing(fields);
  }
  const result = await removeVisit(await getDb(), parsed.data, visitId);
  if (!result.ok) return toState(result, fields);
  refreshEverywhere();
  redirect(`/admin/trees/${parsed.data}?visit-deleted=1#history`);
}

export async function projectVisibilityAction(
  slug: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = projectSlugSchema.safeParse(slug);
  if (!parsed.success) return missing(formFields(formData));
  return run(formData, async (fields) => saveProjectVisibility(await getDb(), parsed.data, fields));
}

export async function treeVisibilityAction(
  publicId: string,
  _previous: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  await requireAdmin();
  const parsed = treePublicIdSchema.safeParse(publicId);
  if (!parsed.success) return missing(formFields(formData));
  return run(formData, async (fields) => saveTreeVisibility(await getDb(), parsed.data, fields));
}
