import "server-only";
import { and, asc, type Column, count, eq, or, sql, type SQL } from "drizzle-orm";
import { type ProjectFilters, toLikePattern } from "@/domain/project-filters";
import type { Project, ProjectSummary } from "@/domain/records";
import type { Database } from "@/server/db/connection";
import { projects, trees } from "@/server/db/schema";

export type { ProjectFilters };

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
  if (filters.query) {
    // SQLite LIKE is case-insensitive for ASCII; wildcards in the query are escaped.
    const pattern = toLikePattern(filters.query);
    const matches = (column: Column) => sql`${column} LIKE ${pattern} ESCAPE '\\'`;
    const search = or(
      matches(projects.name),
      matches(projects.summary),
      matches(projects.locality),
      matches(projects.region),
    );
    if (search) conditions.push(search);
  }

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
