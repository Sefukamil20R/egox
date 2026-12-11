/**
 * Replaces all application data with the illustrative sample dataset.
 *
 * Every record is validated with the same Zod schemas the admin forms use
 * before anything is written, and the whole reset runs in one transaction:
 * either the full dataset is loaded or nothing changes.
 */
import { monitoringEventInputSchema, projectInputSchema, treeInputSchema } from "@/domain/schemas";
import type { Database } from "./connection";
import {
  adminSessions,
  monitoringEvents,
  projects,
  rateLimits,
  recordEdits,
  statusChanges,
  trees,
} from "./schema";
import { SEED_PROJECTS, SEED_STATUS_CHANGES, SEED_TREES } from "./seed-data";

export async function seedDatabase(db: Database) {
  // Validate first, outside the transaction, so a bad record fails fast with a clear message.
  const projectRows = SEED_PROJECTS.map(({ slug, ...input }) => ({
    slug,
    ...projectInputSchema.parse(input),
  }));
  const treeRows = SEED_TREES.map(({ publicId, projectSlug, events, ...input }) => ({
    publicId,
    projectSlug,
    input: treeInputSchema.parse(input),
    events: events.map((event) => monitoringEventInputSchema.parse(event)),
  }));

  await db.transaction(async (tx) => {
    // A reset also ends admin sessions and clears request counters.
    await tx.delete(adminSessions);
    await tx.delete(rateLimits);
    await tx.delete(statusChanges);
    await tx.delete(recordEdits);
    await tx.delete(monitoringEvents);
    await tx.delete(trees);
    await tx.delete(projects);

    const insertedProjects = await tx
      .insert(projects)
      .values(projectRows)
      .returning({ id: projects.id, slug: projects.slug });
    const projectIdBySlug = new Map(insertedProjects.map((p) => [p.slug, p.id]));

    const treeIdByPublicId = new Map<string, string>();
    for (const tree of treeRows) {
      const projectId = projectIdBySlug.get(tree.projectSlug);
      if (!projectId)
        throw new Error(`Seed tree ${tree.publicId}: unknown project ${tree.projectSlug}`);
      const [inserted] = await tx
        .insert(trees)
        .values({ ...tree.input, publicId: tree.publicId, projectId })
        .returning({ id: trees.id });
      if (!inserted) throw new Error(`Seed tree ${tree.publicId} was not inserted`);
      treeIdByPublicId.set(tree.publicId, inserted.id);

      if (tree.events.length > 0) {
        await tx
          .insert(monitoringEvents)
          .values(tree.events.map((event) => ({ ...event, treeId: inserted.id })));
      }
    }

    if (SEED_STATUS_CHANGES.length > 0) {
      await tx.insert(statusChanges).values(
        SEED_STATUS_CHANGES.map((change) => {
          const recordId =
            change.record.type === "project"
              ? projectIdBySlug.get(change.record.slug)
              : treeIdByPublicId.get(change.record.publicId);
          if (!recordId)
            throw new Error(`Seed status change: unknown record ${JSON.stringify(change.record)}`);
          return {
            recordType: change.record.type,
            recordId,
            fromStatus: change.fromStatus,
            toStatus: change.toStatus,
            changedAt: new Date(`${change.changedOn}T12:00:00Z`),
            note: change.note,
            // Sample tree changes each match a monitoring visit; project changes were direct.
            source: change.record.type === "tree" ? ("visit" as const) : ("update" as const),
          };
        }),
      );
    }
  });

  return { projects: projectRows.length, trees: treeRows.length };
}
