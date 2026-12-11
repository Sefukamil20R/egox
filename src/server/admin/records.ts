import "server-only";
/**
 * Validation and saving for every dashboard form. Each function takes the
 * submitted text fields, validates them with the shared schemas, checks the
 * coordinates against the regional boundaries on the server, saves through the
 * transactional repository functions and returns a result the form can show.
 *
 * Authorization is not done here: every server action calls `requireAdmin()`
 * before it calls one of these (see `src/app/admin/actions.ts`).
 */
import type { z } from "zod";
import { projectStatusChangeSchema, revisionSchema, treeCorrectionSchema } from "@/domain/admin";
import { formatCalendarDate } from "@/domain/calendar-date";
import { type FieldErrors, fieldErrors, numberField, optionalText } from "@/domain/form-data";
import { PROJECT_STATUS_INFO } from "@/domain/project";
import { monitoringEventInputSchema, projectInputSchema, treeInputSchema } from "@/domain/schemas";
import { TREE_STATUS_INFO } from "@/domain/tree";
import type { VisitOutcome } from "@/domain/tree-status";
import type { Database } from "@/server/db/connection";
import { verifyRegion } from "@/server/regions";
import {
  RecordNotFoundError,
  RecordRuleError,
  StaleRecordError,
} from "@/server/repositories/errors";
import {
  addMonitoringVisit,
  correctTreeStatus,
  createProject,
  deleteMonitoringVisit,
  deleteProject,
  deleteTree,
  removeTreeFromProject,
  createTree,
  setProjectPublished,
  setProjectStatus,
  setTreePublished,
  updateMonitoringVisit,
  updateProject,
  updateTree,
} from "@/server/repositories/record-writes";

export type Fields = Record<string, string>;

export type SaveResult<T = undefined> =
  | { ok: true; message: string; value: T }
  | { ok: false; message: string; errors: FieldErrors; stale?: boolean };

const INVALID = "Some details need attention. Check the highlighted fields.";

function invalid(error: z.ZodError): SaveResult<never> {
  return { ok: false, message: INVALID, errors: fieldErrors(error) };
}

/** Turns the repository's expected failures into form feedback; anything else is a real error. */
function failure(error: unknown): SaveResult<never> {
  if (error instanceof StaleRecordError) {
    return { ok: false, message: error.message, errors: {}, stale: true };
  }
  if (error instanceof RecordRuleError) {
    return { ok: false, message: INVALID, errors: { [error.field]: error.message } };
  }
  if (error instanceof RecordNotFoundError)
    return { ok: false, message: error.message, errors: {} };
  throw error;
}

async function regionErrors(point: { latitude: number; longitude: number; region: string }) {
  const check = await verifyRegion(point, point.region);
  return check.ok ? null : ({ location: check.message } satisfies FieldErrors);
}

function revisionOf(fields: Fields): string | null {
  const parsed = revisionSchema.safeParse(fields.revision);
  return parsed.success ? parsed.data : null;
}

const STALE_FORM: SaveResult<never> = {
  ok: false,
  message: "This form is out of date. Reload the page and try again.",
  errors: {},
  stale: true,
};

/* ---------------------------------------------------------------- Projects */

function projectFields(fields: Fields, status: string | undefined) {
  return {
    name: fields.name,
    summary: fields.summary,
    description: fields.description?.replace(/\r\n/g, "\n"),
    category: fields.category,
    status,
    region: fields.region,
    locality: fields.locality,
    latitude: numberField(fields.latitude),
    longitude: numberField(fields.longitude),
    startDate: optionalText(fields.startDate),
    endDate: optionalText(fields.endDate),
  };
}

export async function saveNewProject(db: Database, fields: Fields): Promise<SaveResult<string>> {
  const parsed = projectInputSchema.safeParse(projectFields(fields, fields.status));
  if (!parsed.success) return invalid(parsed.error);
  const location = await regionErrors(parsed.data);
  if (location) return { ok: false, message: INVALID, errors: location };
  const published = fields.draft !== "on";
  const { slug } = await createProject(db, parsed.data, published);
  return {
    ok: true,
    message: published
      ? `${parsed.data.name} was created.`
      : `${parsed.data.name} was saved as a draft. It stays off the public site until you publish it.`,
    value: slug,
  };
}

export async function saveProject(db: Database, slug: string, fields: Fields): Promise<SaveResult> {
  const revision = revisionOf(fields);
  if (!revision) return STALE_FORM;
  // Status is changed separately; a valid placeholder lets the shared schema check the rest.
  const parsed = projectInputSchema.safeParse(projectFields(fields, "planned"));
  if (!parsed.success) return invalid(parsed.error);
  const location = await regionErrors(parsed.data);
  if (location) return { ok: false, message: INVALID, errors: location };
  const { status: _placeholder, ...details } = parsed.data;
  try {
    const { fields: changed } = await updateProject(db, slug, revision, details);
    return {
      ok: true,
      message: changed.length > 0 ? "Project details saved." : "No changes to save.",
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function changeProjectStatus(
  db: Database,
  slug: string,
  fields: Fields,
): Promise<SaveResult> {
  const revision = revisionOf(fields);
  if (!revision) return STALE_FORM;
  const parsed = projectStatusChangeSchema.safeParse({ status: fields.status, note: fields.note });
  if (!parsed.success) return invalid(parsed.error);
  try {
    const { to } = await setProjectStatus(db, slug, revision, parsed.data);
    return {
      ok: true,
      message: `Status changed to ${PROJECT_STATUS_INFO[to].label}.`,
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

/* ------------------------------------------------------------------- Trees */

const treeDetailsSchema = treeInputSchema.omit({ status: true });

function treeFields(fields: Fields) {
  return {
    projectId: optionalText(fields.projectId),
    species: fields.species,
    commonName: optionalText(fields.commonName),
    plantedOn: fields.plantedOn,
    region: fields.region,
    locality: fields.locality,
    latitude: numberField(fields.latitude),
    longitude: numberField(fields.longitude),
    contributorName: fields.contributorName,
  };
}

export async function saveNewTree(db: Database, fields: Fields): Promise<SaveResult<string>> {
  const parsed = treeInputSchema.safeParse({ ...treeFields(fields), status: fields.status });
  if (!parsed.success) return invalid(parsed.error);
  const location = await regionErrors(parsed.data);
  if (location) return { ok: false, message: INVALID, errors: location };
  try {
    const published = fields.draft !== "on";
    const { publicId } = await createTree(db, parsed.data, undefined, published);
    return {
      ok: true,
      message: published
        ? `Tree ${publicId} was registered.`
        : `Tree ${publicId} was saved as a draft. It stays off the public site until you publish it.`,
      value: publicId,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function saveTree(
  db: Database,
  publicId: string,
  fields: Fields,
): Promise<SaveResult> {
  const revision = revisionOf(fields);
  if (!revision) return STALE_FORM;
  const parsed = treeDetailsSchema.safeParse(treeFields(fields));
  if (!parsed.success) return invalid(parsed.error);
  const location = await regionErrors(parsed.data);
  if (location) return { ok: false, message: INVALID, errors: location };
  try {
    const { fields: changed } = await updateTree(db, publicId, revision, parsed.data);
    return {
      ok: true,
      message: changed.length > 0 ? "Tree details saved." : "No changes to save.",
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function correctTree(
  db: Database,
  publicId: string,
  fields: Fields,
): Promise<SaveResult> {
  const revision = revisionOf(fields);
  if (!revision) return STALE_FORM;
  const parsed = treeCorrectionSchema.safeParse({ status: fields.status, note: fields.note });
  if (!parsed.success) return invalid(parsed.error);
  try {
    const { to } = await correctTreeStatus(db, publicId, revision, parsed.data);
    return {
      ok: true,
      message: `Status corrected to ${TREE_STATUS_INFO[to].label}. The reason is shown in the tree's history.`,
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

/** What happened to the tree's status, in words the person recording the visit can act on. */
export function describeVisitOutcome(outcome: VisitOutcome, verb: "recorded" | "saved"): string {
  if (outcome.applied) {
    return outcome.from === outcome.to
      ? `Visit ${verb}. The tree's status stays ${TREE_STATUS_INFO[outcome.to].label}.`
      : `Visit ${verb}. The tree's status changed from ${TREE_STATUS_INFO[outcome.from].label} to ${TREE_STATUS_INFO[outcome.to].label}.`;
  }
  const newer = outcome.newerBasis === "correction" ? "status correction" : "visit";
  return `Visit ${verb}. It is dated before the latest ${newer} (${formatCalendarDate(outcome.newerDate)}), so it does not change the tree's status, which stays ${TREE_STATUS_INFO[outcome.status].label}.`;
}

function visitFields(fields: Fields) {
  return {
    observedOn: fields.observedOn,
    condition: fields.condition,
    note: fields.note,
    recordedBy: fields.recordedBy,
  };
}

export async function recordVisit(
  db: Database,
  publicId: string,
  fields: Fields,
): Promise<SaveResult> {
  const parsed = monitoringEventInputSchema.safeParse(visitFields(fields));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const { outcome } = await addMonitoringVisit(db, publicId, parsed.data);
    return { ok: true, message: describeVisitOutcome(outcome, "recorded"), value: undefined };
  } catch (error) {
    return failure(error);
  }
}

export async function saveVisit(
  db: Database,
  publicId: string,
  visitId: string,
  fields: Fields,
): Promise<SaveResult> {
  const parsed = monitoringEventInputSchema.safeParse(visitFields(fields));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const { outcome, fields: changed } = await updateMonitoringVisit(
      db,
      publicId,
      visitId,
      parsed.data,
    );
    return {
      ok: true,
      message: changed.length > 0 ? describeVisitOutcome(outcome, "saved") : "No changes to save.",
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

/* ---------------------------------------------------------------- Deletion */

export async function removeProject(
  db: Database,
  slug: string,
  fields: Fields,
): Promise<SaveResult<string>> {
  const revision = revisionOf(fields);
  if (!revision) return STALE_FORM;
  try {
    const { name, detachedTrees } = await deleteProject(db, slug, revision);
    const kept =
      detachedTrees === 0
        ? ""
        : ` Its ${detachedTrees === 1 ? "tree was" : `${detachedTrees} trees were`} kept and ${detachedTrees === 1 ? "is" : "are"} no longer part of a project.`;
    return { ok: true, message: `${name} was deleted.${kept}`, value: name };
  } catch (error) {
    return failure(error);
  }
}

export async function removeTree(
  db: Database,
  publicId: string,
  fields: Fields,
): Promise<SaveResult<string>> {
  const revision = revisionOf(fields);
  if (!revision) return STALE_FORM;
  try {
    const { species } = await deleteTree(db, publicId, revision);
    return { ok: true, message: `${species} (${publicId}) was deleted.`, value: publicId };
  } catch (error) {
    return failure(error);
  }
}

export async function detachTree(
  db: Database,
  publicId: string,
  projectSlug: string,
): Promise<SaveResult> {
  try {
    await removeTreeFromProject(db, publicId, projectSlug);
    return {
      ok: true,
      message: `${publicId} was removed from the project. The tree and its history are kept.`,
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

export async function removeVisit(
  db: Database,
  publicId: string,
  visitId: string,
): Promise<SaveResult> {
  try {
    const { observedOn, from, to } = await deleteMonitoringVisit(db, publicId, visitId);
    const status =
      from === to
        ? `The tree's status stays ${TREE_STATUS_INFO[to].label}.`
        : `The tree's status changed from ${TREE_STATUS_INFO[from].label} to ${TREE_STATUS_INFO[to].label}.`;
    return {
      ok: true,
      message: `The visit of ${formatCalendarDate(observedOn)} was deleted. ${status}`,
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

/* -------------------------------------------------------------- Visibility */

function publishedField(fields: Fields): boolean | null {
  if (fields.published === "true") return true;
  if (fields.published === "false") return false;
  return null;
}

/** Publishes a project, or returns it to draft so it leaves the public site. */
export async function saveProjectVisibility(
  db: Database,
  slug: string,
  fields: Fields,
): Promise<SaveResult> {
  const published = publishedField(fields);
  if (published === null) return { ok: false, message: INVALID, errors: {} };
  try {
    await setProjectPublished(db, slug, published);
    return {
      ok: true,
      message: published
        ? "The project is now public, with its published trees."
        : "The project is now a draft. It and its trees are hidden from the public site.",
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}

/** Publishes a tree, or returns it to draft so it leaves the public site. */
export async function saveTreeVisibility(
  db: Database,
  publicId: string,
  fields: Fields,
): Promise<SaveResult> {
  const published = publishedField(fields);
  if (published === null) return { ok: false, message: INVALID, errors: {} };
  try {
    await setTreePublished(db, publicId, published);
    return {
      ok: true,
      message: published
        ? "The tree is now public. Its tag opens its profile."
        : "The tree is now a draft. Its profile and tag page are hidden from the public site.",
      value: undefined,
    };
  } catch (error) {
    return failure(error);
  }
}
