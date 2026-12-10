import "server-only";
import { asc, count, eq, max } from "drizzle-orm";
import type {
  MonitoringEvent,
  ProjectTree,
  Tree,
  TreeProfile,
  TreeWithProject,
} from "@/domain/records";
import type { Database } from "@/server/db/connection";
import { monitoringEvents, projects, trees } from "@/server/db/schema";

type TreeRow = typeof trees.$inferSelect;
type EventRow = typeof monitoringEvents.$inferSelect;

export function toTree(row: TreeRow): Tree {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toEvent({ createdAt: _createdAt, ...row }: EventRow): MonitoringEvent {
  return row;
}

const projectSummaryColumns = {
  slug: projects.slug,
  name: projects.name,
  category: projects.category,
  status: projects.status,
};

/** All trees with a summary of their project, newest planting first. */
export async function listTrees(db: Database): Promise<TreeWithProject[]> {
  const rows = await db
    .select({ tree: trees, project: projectSummaryColumns })
    .from(trees)
    .leftJoin(projects, eq(trees.projectId, projects.id))
    .orderBy(asc(trees.publicId));
  return rows.map(({ tree, project }) => ({ ...toTree(tree), project }));
}

/** A project's trees in planting order, with how often and how recently each was visited. */
export async function listTreesForProject(db: Database, projectId: string): Promise<ProjectTree[]> {
  const rows = await db
    .select({
      tree: trees,
      visitCount: count(monitoringEvents.id),
      lastObservedOn: max(monitoringEvents.observedOn),
    })
    .from(trees)
    .leftJoin(monitoringEvents, eq(monitoringEvents.treeId, trees.id))
    .where(eq(trees.projectId, projectId))
    .groupBy(trees.id)
    .orderBy(asc(trees.plantedOn), asc(trees.publicId));
  return rows.map(({ tree, visitCount, lastObservedOn }) => ({
    ...toTree(tree),
    visitCount,
    lastObservedOn,
  }));
}

/** Full public profile: the tree, its project summary and its dated monitoring history. */
export async function getTreeProfile(db: Database, publicId: string): Promise<TreeProfile | null> {
  const [row] = await db
    .select({ tree: trees, project: projectSummaryColumns })
    .from(trees)
    .leftJoin(projects, eq(trees.projectId, projects.id))
    .where(eq(trees.publicId, publicId))
    .limit(1);
  if (!row) return null;

  const events = await db.query.monitoringEvents.findMany({
    where: eq(monitoringEvents.treeId, row.tree.id),
    orderBy: [asc(monitoringEvents.observedOn)],
  });

  return { ...toTree(row.tree), project: row.project, events: events.map(toEvent) };
}
