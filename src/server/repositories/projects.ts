import "server-only";
import { and, asc, count, eq, type SQL } from "drizzle-orm";
import type { EthiopiaRegion } from "@/config/ethiopia";
import type { ProjectCategory, ProjectStatus } from "@/domain/project";
import type { Project, ProjectSummary } from "@/domain/records";
import type { Database } from "@/server/db/connection";
import { projects, trees } from "@/server/db/schema";

export type ProjectFilters = {
  category?: ProjectCategory;
  status?: ProjectStatus;
  region?: EthiopiaRegion;
};

type ProjectRow = typeof projects.$inferSelect;

export function toProject(row: ProjectRow): Project {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Projects with their tree counts, ordered by name. */
export async function listProjects(
  db: Database,
  filters: ProjectFilters = {},
): Promise<ProjectSummary[]> {
  const conditions: SQL[] = [];
  if (filters.category) conditions.push(eq(projects.category, filters.category));
  if (filters.status) conditions.push(eq(projects.status, filters.status));
  if (filters.region) conditions.push(eq(projects.region, filters.region));

  const rows = await db
    .select({ project: projects, treeCount: count(trees.id) })
    .from(projects)
    .leftJoin(trees, eq(trees.projectId, projects.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .groupBy(projects.id)
    .orderBy(asc(projects.name));

  return rows.map(({ project, treeCount }) => ({ ...toProject(project), treeCount }));
}

export async function getProjectBySlug(db: Database, slug: string): Promise<Project | null> {
  const row = await db.query.projects.findFirst({ where: eq(projects.slug, slug) });
  return row ? toProject(row) : null;
}
