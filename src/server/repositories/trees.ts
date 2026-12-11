import "server-only";
import { and, asc, type Column, count, eq, isNull, max, or, sql, type SQL } from "drizzle-orm";
import { toLikePattern } from "@/domain/project-filters";
import type { TreeFilters } from "@/domain/tree-filters";
import type {
  MonitoringEvent,
  ProjectTree,
  Tree,
  TreeListItem,
  TreeProfile,
} from "@/domain/records";
import type { Database } from "@/server/db/connection";
import { monitoringEvents, projects, trees } from "@/server/db/schema";
import type { Visibility } from "./projects";

/** Public view: the tree is published and so is its project, if it has one. */
function publicTree(): SQL {
  return and(
    eq(trees.published, true),
    or(isNull(trees.projectId), eq(projects.published, true)),
  ) as SQL;
}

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

/**
 * Trees with a summary of their project and of their monitoring, by public ID.
 * The text query matches ID, species, common name, place, project and planter.
 */
export async function listTrees(
  db: Database,
  filters: TreeFilters = {},
  { includeDrafts = false }: Visibility = {},
): Promise<TreeListItem[]> {
  const conditions: SQL[] = [];
  if (!includeDrafts) conditions.push(publicTree());
  if (filters.status) conditions.push(eq(trees.status, filters.status));
  if (filters.region) conditions.push(eq(trees.region, filters.region));
  if (filters.project) conditions.push(eq(projects.slug, filters.project));
  if (filters.query) {
    // SQLite LIKE is case-insensitive for ASCII; wildcards in the query are escaped.
    const pattern = toLikePattern(filters.query);
    const matches = (column: Column) => sql`${column} LIKE ${pattern} ESCAPE '\\'`;
    const search = or(
      matches(trees.publicId),
      matches(trees.species),
      matches(trees.commonName),
      matches(trees.locality),
      matches(trees.region),
      matches(trees.contributorName),
      matches(projects.name),
    );
    if (search) conditions.push(search);
  }

  const rows = await db
    .select({
      tree: trees,
      project: projectSummaryColumns,
      visitCount: count(monitoringEvents.id),
      lastObservedOn: max(monitoringEvents.observedOn),
    })
    .from(trees)
    .leftJoin(projects, eq(trees.projectId, projects.id))
    .leftJoin(monitoringEvents, eq(monitoringEvents.treeId, trees.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .groupBy(trees.id)
    .orderBy(asc(trees.publicId));
  return rows.map(({ tree, project, visitCount, lastObservedOn }) => ({
    ...toTree(tree),
    project: project?.slug ? project : null,
    visitCount,
    lastObservedOn,
  }));
}

/** A project's trees in planting order, with how often and how recently each was visited. */
export async function listTreesForProject(
  db: Database,
  projectId: string,
  { includeDrafts = false }: Visibility = {},
): Promise<ProjectTree[]> {
  const rows = await db
    .select({
      tree: trees,
      visitCount: count(monitoringEvents.id),
      lastObservedOn: max(monitoringEvents.observedOn),
    })
    .from(trees)
    .leftJoin(monitoringEvents, eq(monitoringEvents.treeId, trees.id))
    .where(
      includeDrafts
        ? eq(trees.projectId, projectId)
        : and(eq(trees.projectId, projectId), eq(trees.published, true)),
    )
    .groupBy(trees.id)
    .orderBy(asc(trees.plantedOn), asc(trees.publicId));
  return rows.map(({ tree, visitCount, lastObservedOn }) => ({
    ...toTree(tree),
    visitCount,
    lastObservedOn,
  }));
}

/** Full public profile: the tree, its project summary and its dated monitoring history. */
export async function getTreeProfile(
  db: Database,
  publicId: string,
  { includeDrafts = false }: Visibility = {},
): Promise<TreeProfile | null> {
  const [row] = await db
    .select({ tree: trees, project: projectSummaryColumns })
    .from(trees)
    .leftJoin(projects, eq(trees.projectId, projects.id))
    .where(
      includeDrafts
        ? eq(trees.publicId, publicId)
        : and(eq(trees.publicId, publicId), publicTree()),
    )
    .limit(1);
  if (!row) return null;

  const events = await db.query.monitoringEvents.findMany({
    where: eq(monitoringEvents.treeId, row.tree.id),
    orderBy: [asc(monitoringEvents.observedOn)],
  });

  return { ...toTree(row.tree), project: row.project, events: events.map(toEvent) };
}

/** Every monitoring visit, oldest first, for building per-tree summaries in one query. */
export async function listMonitoringEvents(db: Database): Promise<MonitoringEvent[]> {
  const rows = await db.query.monitoringEvents.findMany({
    orderBy: [asc(monitoringEvents.observedOn)],
  });
  return rows.map(toEvent);
}
