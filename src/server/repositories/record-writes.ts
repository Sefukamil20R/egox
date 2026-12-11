import "server-only";
/**
 * Every change the management dashboard can make. Each function runs in one
 * transaction: the record, its status history and its edit history are
 * written together or not at all. Stale edits are refused by comparing the
 * record's `updatedAt` with the revision the form was opened at.
 *
 * Input is already validated by the callers (`src/server/admin/records.ts`);
 * rules that need other rows (visit dates, the tree-status rule) are checked
 * here, inside the transaction, so concurrent changes cannot slip between the
 * check and the write.
 */
import { and, asc, eq, like, or } from "drizzle-orm";
import type { StatusChangeSource } from "@/domain/admin";
import { changedFields } from "@/domain/admin";
import { todayCalendarDate } from "@/domain/calendar-date";
import { generateTreePublicId, slugify } from "@/domain/identifiers";
import type { ProjectStatus } from "@/domain/project";
import type { MonitoringEventInput, ProjectInput, TreeInput } from "@/domain/schemas";
import type { TreeStatus } from "@/domain/tree";
import {
  deriveTreeStatus,
  plantingDateProblem,
  visitDateProblem,
  visitOutcome,
  type VisitOutcome,
} from "@/domain/tree-status";
import type { Database } from "@/server/db/connection";
import { monitoringEvents, projects, recordEdits, statusChanges, trees } from "@/server/db/schema";
import { RecordNotFoundError, RecordRuleError, StaleRecordError } from "./errors";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

const PROJECT_DETAIL_FIELDS = [
  "name",
  "summary",
  "description",
  "category",
  "region",
  "locality",
  "latitude",
  "longitude",
  "startDate",
  "endDate",
] as const;

const TREE_DETAIL_FIELDS = [
  "projectId",
  "species",
  "commonName",
  "plantedOn",
  "region",
  "locality",
  "latitude",
  "longitude",
  "contributorName",
] as const;

export type ProjectDetails = Omit<ProjectInput, "status">;
export type TreeDetails = Omit<TreeInput, "status">;

function assertFresh(updatedAt: Date, revision: string) {
  if (updatedAt.toISOString() !== revision) throw new StaleRecordError();
}

/** Stores optional text and dates as NULL, never as empty strings. */
const nullable = <T>(value: T | undefined): T | null => value ?? null;

function projectColumns(input: ProjectDetails) {
  return {
    ...input,
    startDate: nullable(input.startDate),
    endDate: nullable(input.endDate),
  };
}

function treeColumns(input: TreeDetails) {
  return { ...input, projectId: nullable(input.projectId), commonName: nullable(input.commonName) };
}

async function logStatus(
  tx: Tx,
  change: {
    recordType: "project" | "tree";
    recordId: string;
    fromStatus: string | null;
    toStatus: string;
    source: StatusChangeSource;
    note?: string | null;
    changedAt?: Date;
  },
) {
  await tx.insert(statusChanges).values({ ...change, note: change.note ?? null });
}

async function logEdit(tx: Tx, recordType: "project" | "tree", recordId: string, fields: string[]) {
  if (fields.length > 0) await tx.insert(recordEdits).values({ recordType, recordId, fields });
}

async function assertProjectExists(tx: Tx, projectId: string | undefined) {
  if (!projectId) return;
  const found = await tx.query.projects.findFirst({
    where: eq(projects.id, projectId),
    columns: { id: true },
  });
  if (!found) throw new RecordRuleError("projectId", "Choose a project from the list");
}

/** A slug from the name, with -2, -3… appended if it is taken. Slugs never change afterwards. */
async function uniqueSlug(tx: Tx, name: string): Promise<string> {
  const base = slugify(name) || "project";
  const taken = new Set(
    (
      await tx
        .select({ slug: projects.slug })
        .from(projects)
        .where(or(eq(projects.slug, base), like(projects.slug, `${base}-%`)))
    ).map((row) => row.slug),
  );
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base.slice(0, 80 - String(n).length - 1)}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/* ---------------------------------------------------------------- Projects */

export async function createProject(db: Database, input: ProjectInput, published = true) {
  return db.transaction(async (tx) => {
    const slug = await uniqueSlug(tx, input.name);
    const { status, ...details } = input;
    const [row] = await tx
      .insert(projects)
      .values({ ...projectColumns(details), status, slug, published })
      .returning({ id: projects.id, slug: projects.slug });
    if (!row) throw new Error("Project was not created");
    await logStatus(tx, {
      recordType: "project",
      recordId: row.id,
      fromStatus: null,
      toStatus: status,
      source: "created",
    });
    return row;
  });
}

export async function updateProject(
  db: Database,
  slug: string,
  revision: string,
  input: ProjectDetails,
) {
  return db.transaction(async (tx) => {
    const current = await tx.query.projects.findFirst({ where: eq(projects.slug, slug) });
    if (!current) throw new RecordNotFoundError("Project");
    assertFresh(current.updatedAt, revision);
    const next = projectColumns(input);
    const fields = changedFields(current, next, PROJECT_DETAIL_FIELDS);
    if (fields.length === 0) return { slug, fields };
    await tx.update(projects).set(next).where(eq(projects.id, current.id));
    await logEdit(tx, "project", current.id, fields);
    return { slug, fields };
  });
}

export async function setProjectStatus(
  db: Database,
  slug: string,
  revision: string,
  change: { status: ProjectStatus; note?: string },
) {
  return db.transaction(async (tx) => {
    const current = await tx.query.projects.findFirst({ where: eq(projects.slug, slug) });
    if (!current) throw new RecordNotFoundError("Project");
    assertFresh(current.updatedAt, revision);
    if (current.status === change.status) {
      throw new RecordRuleError("status", "The project already has this status");
    }
    await tx.update(projects).set({ status: change.status }).where(eq(projects.id, current.id));
    await logStatus(tx, {
      recordType: "project",
      recordId: current.id,
      fromStatus: current.status,
      toStatus: change.status,
      source: "update",
      note: change.note,
    });
    return { from: current.status, to: change.status };
  });
}

/* ------------------------------------------------------------------- Trees */

const PUBLIC_ID_ATTEMPTS = 5;

export async function createTree(
  db: Database,
  input: TreeInput,
  today = todayCalendarDate(),
  published = true,
) {
  const problem = plantingDateProblem(input.plantedOn, null, today);
  if (problem) throw new RecordRuleError("plantedOn", problem);
  return db.transaction(async (tx) => {
    await assertProjectExists(tx, input.projectId);
    const { status, ...details } = input;
    for (let attempt = 1; ; attempt += 1) {
      const publicId = generateTreePublicId();
      const clash = await tx.query.trees.findFirst({
        where: eq(trees.publicId, publicId),
        columns: { id: true },
      });
      if (clash) {
        if (attempt >= PUBLIC_ID_ATTEMPTS) throw new Error("Could not allocate a tree ID");
        continue;
      }
      const [row] = await tx
        .insert(trees)
        .values({ ...treeColumns(details), status, publicId, published })
        .returning({ id: trees.id, publicId: trees.publicId });
      if (!row) throw new Error("Tree was not created");
      await logStatus(tx, {
        recordType: "tree",
        recordId: row.id,
        fromStatus: null,
        toStatus: status,
        source: "created",
      });
      return row;
    }
  });
}

async function loadTreeForUpdate(tx: Tx, publicId: string) {
  const tree = await tx.query.trees.findFirst({ where: eq(trees.publicId, publicId) });
  if (!tree) throw new RecordNotFoundError("Tree");
  return tree;
}

async function statusInputs(tx: Tx | Database, treeId: string) {
  const [visits, corrections] = await Promise.all([
    tx.query.monitoringEvents.findMany({
      where: eq(monitoringEvents.treeId, treeId),
      orderBy: [asc(monitoringEvents.observedOn), asc(monitoringEvents.createdAt)],
    }),
    tx.query.statusChanges.findMany({
      where: and(
        eq(statusChanges.recordType, "tree"),
        eq(statusChanges.recordId, treeId),
        eq(statusChanges.source, "correction"),
      ),
    }),
  ]);
  return {
    visits: visits.map((v) => ({ ...v, recordedAt: v.createdAt.toISOString() })),
    corrections: corrections.map((c) => ({
      changedOn: todayCalendarDate(c.changedAt),
      toStatus: c.toStatus as TreeStatus,
      recordedAt: c.changedAt.toISOString(),
    })),
  };
}

/** Where a tree's current status comes from, by the same rule the writes apply. */
export async function treeStatusBasis(db: Database, tree: { id: string; status: TreeStatus }) {
  const { visits, corrections } = await statusInputs(db, tree.id);
  return deriveTreeStatus(tree.status, visits, corrections);
}

export async function updateTree(
  db: Database,
  publicId: string,
  revision: string,
  input: TreeDetails,
  today = todayCalendarDate(),
) {
  return db.transaction(async (tx) => {
    const current = await loadTreeForUpdate(tx, publicId);
    assertFresh(current.updatedAt, revision);
    await assertProjectExists(tx, input.projectId);
    const first = await tx.query.monitoringEvents.findFirst({
      where: eq(monitoringEvents.treeId, current.id),
      orderBy: [asc(monitoringEvents.observedOn)],
      columns: { observedOn: true },
    });
    const problem = plantingDateProblem(input.plantedOn, first?.observedOn ?? null, today);
    if (problem) throw new RecordRuleError("plantedOn", problem);
    const next = treeColumns(input);
    const fields = changedFields(current, next, TREE_DETAIL_FIELDS);
    if (fields.length === 0) return { publicId, fields };
    await tx.update(trees).set(next).where(eq(trees.id, current.id));
    await logEdit(tx, "tree", current.id, fields);
    return { publicId, fields };
  });
}

/** A manual status correction, always with its reason. */
export async function correctTreeStatus(
  db: Database,
  publicId: string,
  revision: string,
  change: { status: TreeStatus; note: string },
) {
  return db.transaction(async (tx) => {
    const current = await loadTreeForUpdate(tx, publicId);
    assertFresh(current.updatedAt, revision);
    if (current.status === change.status) {
      throw new RecordRuleError("status", "The tree already has this status");
    }
    await tx.update(trees).set({ status: change.status }).where(eq(trees.id, current.id));
    await logStatus(tx, {
      recordType: "tree",
      recordId: current.id,
      fromStatus: current.status,
      toStatus: change.status,
      source: "correction",
      note: change.note,
    });
    return { from: current.status, to: change.status };
  });
}

/**
 * Applies the tree-status rule after a visit was added or edited: the status
 * follows the most recent dated information, and every change is logged.
 */
async function settleTreeStatus(
  tx: Tx,
  tree: { id: string; status: TreeStatus },
  visit: {
    id: string;
    observedOn: string;
    condition: TreeStatus;
    note: string;
    recordedAt: string;
  },
  before: Awaited<ReturnType<typeof statusInputs>>,
): Promise<VisitOutcome> {
  const outcome = visitOutcome(visit, {
    recorded: tree.status,
    visits: before.visits,
    corrections: before.corrections,
  });
  const others = before.visits.filter((v) => v.id !== visit.id);
  const settled = deriveTreeStatus(tree.status, [...others, visit], before.corrections);
  if (settled.status !== tree.status) {
    await tx.update(trees).set({ status: settled.status }).where(eq(trees.id, tree.id));
    await logStatus(tx, {
      recordType: "tree",
      recordId: tree.id,
      fromStatus: tree.status,
      toStatus: settled.status,
      source: "visit",
      note: settled.kind === "visit" && settled.date === visit.observedOn ? visit.note : null,
    });
  }
  return outcome;
}

export async function addMonitoringVisit(
  db: Database,
  publicId: string,
  input: MonitoringEventInput,
  today = todayCalendarDate(),
) {
  return db.transaction(async (tx) => {
    const tree = await loadTreeForUpdate(tx, publicId);
    const problem = visitDateProblem(input.observedOn, tree.plantedOn, today);
    if (problem) throw new RecordRuleError("observedOn", problem);
    const before = await statusInputs(tx, tree.id);
    const [row] = await tx
      .insert(monitoringEvents)
      .values({ ...input, treeId: tree.id })
      .returning({ id: monitoringEvents.id, createdAt: monitoringEvents.createdAt });
    if (!row) throw new Error("Visit was not recorded");
    const outcome = await settleTreeStatus(
      tx,
      tree,
      { ...input, id: row.id, recordedAt: row.createdAt.toISOString() },
      before,
    );
    return { id: row.id, outcome };
  });
}

export async function updateMonitoringVisit(
  db: Database,
  publicId: string,
  visitId: string,
  input: MonitoringEventInput,
  today = todayCalendarDate(),
) {
  return db.transaction(async (tx) => {
    const tree = await loadTreeForUpdate(tx, publicId);
    const visit = await tx.query.monitoringEvents.findFirst({
      where: and(eq(monitoringEvents.id, visitId), eq(monitoringEvents.treeId, tree.id)),
    });
    if (!visit) throw new RecordNotFoundError("Visit");
    const problem = visitDateProblem(input.observedOn, tree.plantedOn, today);
    if (problem) throw new RecordRuleError("observedOn", problem);
    const before = await statusInputs(tx, tree.id);
    await tx.update(monitoringEvents).set(input).where(eq(monitoringEvents.id, visit.id));
    const fields = changedFields(visit, input, ["observedOn", "condition", "note", "recordedBy"]);
    if (fields.length > 0)
      await logEdit(
        tx,
        "tree",
        tree.id,
        fields.map((f) => `visit.${f}`),
      );
    // An edited visit keeps the time it was first recorded.
    const outcome = await settleTreeStatus(
      tx,
      tree,
      { ...input, id: visit.id, recordedAt: visit.createdAt.toISOString() },
      before,
    );
    return { id: visit.id, outcome, fields };
  });
}

/* ---------------------------------------------------------------- Deletion */

async function clearHistory(tx: Tx, recordType: "project" | "tree", recordId: string) {
  await tx
    .delete(statusChanges)
    .where(and(eq(statusChanges.recordType, recordType), eq(statusChanges.recordId, recordId)));
  await tx
    .delete(recordEdits)
    .where(and(eq(recordEdits.recordType, recordType), eq(recordEdits.recordId, recordId)));
}

/**
 * Deletes a project and its history. Its trees are kept, so their public IDs
 * and QR codes keep working; they are detached and the edit is logged on each.
 */
export async function deleteProject(db: Database, slug: string, revision: string) {
  return db.transaction(async (tx) => {
    const current = await tx.query.projects.findFirst({ where: eq(projects.slug, slug) });
    if (!current) throw new RecordNotFoundError("Project");
    assertFresh(current.updatedAt, revision);
    const detached = await tx
      .update(trees)
      .set({ projectId: null })
      .where(eq(trees.projectId, current.id))
      .returning({ id: trees.id });
    for (const tree of detached) await logEdit(tx, "tree", tree.id, ["projectId"]);
    await clearHistory(tx, "project", current.id);
    await tx.delete(projects).where(eq(projects.id, current.id));
    return { name: current.name, detachedTrees: detached.length };
  });
}

/** Deletes a tree with its visits and history. Its QR tag then opens the not-found page. */
export async function deleteTree(db: Database, publicId: string, revision: string) {
  return db.transaction(async (tx) => {
    const current = await loadTreeForUpdate(tx, publicId);
    assertFresh(current.updatedAt, revision);
    await tx.delete(monitoringEvents).where(eq(monitoringEvents.treeId, current.id));
    await clearHistory(tx, "tree", current.id);
    await tx.delete(trees).where(eq(trees.id, current.id));
    return { publicId: current.publicId, species: current.species };
  });
}

/** Takes a tree out of its project (the tree itself is kept). */
export async function removeTreeFromProject(db: Database, publicId: string, projectSlug: string) {
  return db.transaction(async (tx) => {
    const current = await loadTreeForUpdate(tx, publicId);
    const project = await tx.query.projects.findFirst({
      where: eq(projects.slug, projectSlug),
      columns: { id: true },
    });
    if (!project || current.projectId !== project.id) {
      throw new RecordRuleError("projectId", "This tree is no longer part of the project");
    }
    await tx.update(trees).set({ projectId: null }).where(eq(trees.id, current.id));
    await logEdit(tx, "tree", current.id, ["projectId"]);
    return { publicId: current.publicId };
  });
}

/**
 * Deletes a monitoring visit and re-applies the tree-status rule without it.
 * If the status changes, the change is logged with the reason.
 */
export async function deleteMonitoringVisit(db: Database, publicId: string, visitId: string) {
  return db.transaction(async (tx) => {
    const tree = await loadTreeForUpdate(tx, publicId);
    const visit = await tx.query.monitoringEvents.findFirst({
      where: and(eq(monitoringEvents.id, visitId), eq(monitoringEvents.treeId, tree.id)),
    });
    if (!visit) throw new RecordNotFoundError("Visit");
    await tx.delete(monitoringEvents).where(eq(monitoringEvents.id, visit.id));
    const { visits, corrections } = await statusInputs(tx, tree.id);
    // With no other information left, the tree returns to its registered status.
    const registered = await tx.query.statusChanges.findFirst({
      where: and(
        eq(statusChanges.recordType, "tree"),
        eq(statusChanges.recordId, tree.id),
        eq(statusChanges.source, "created"),
      ),
    });
    const fallback = (registered?.toStatus as TreeStatus | undefined) ?? tree.status;
    const settled = deriveTreeStatus(fallback, visits, corrections);
    if (settled.status !== tree.status) {
      await tx.update(trees).set({ status: settled.status }).where(eq(trees.id, tree.id));
      await logStatus(tx, {
        recordType: "tree",
        recordId: tree.id,
        fromStatus: tree.status,
        toStatus: settled.status,
        source: "visit",
        note: `The visit of ${visit.observedOn} was removed.`,
      });
    }
    await logEdit(tx, "tree", tree.id, ["visit.removed"]);
    return { observedOn: visit.observedOn, from: tree.status, to: settled.status };
  });
}

/* -------------------------------------------------------------- Visibility */

/** Publishes a project or returns it to draft; the change is kept in its edit history. */
export async function setProjectPublished(db: Database, slug: string, published: boolean) {
  return db.transaction(async (tx) => {
    const current = await tx.query.projects.findFirst({ where: eq(projects.slug, slug) });
    if (!current) throw new RecordNotFoundError("Record");
    if (current.published === published) return;
    await tx.update(projects).set({ published }).where(eq(projects.id, current.id));
    await logEdit(tx, "project", current.id, ["published"]);
  });
}

/** Publishes a tree or returns it to draft; the change is kept in its edit history. */
export async function setTreePublished(db: Database, publicId: string, published: boolean) {
  return db.transaction(async (tx) => {
    const current = await tx.query.trees.findFirst({ where: eq(trees.publicId, publicId) });
    if (!current) throw new RecordNotFoundError("Record");
    if (current.published === published) return;
    await tx.update(trees).set({ published }).where(eq(trees.id, current.id));
    await logEdit(tx, "tree", current.id, ["published"]);
  });
}
