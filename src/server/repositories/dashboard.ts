import "server-only";
/**
 * Read models for the management dashboard: figures counted from the records,
 * recent activity and the records that need someone's attention. Nothing here
 * is estimated; every number is a count of rows.
 */
import { desc, eq, sql } from "drizzle-orm";
import { daysBetween } from "@/domain/tree-history";
import type { ProjectStatus } from "@/domain/project";
import { PROJECT_STATUSES } from "@/domain/project";
import type { StatusChangeSource } from "@/domain/admin";
import type { TreeStatus } from "@/domain/tree";
import { TREE_STATUSES } from "@/domain/tree";
import type { Database } from "@/server/db/connection";
import { monitoringEvents, projects, statusChanges, trees } from "@/server/db/schema";
import { listProjects } from "./projects";
import { listTrees } from "./trees";

/** The dashboard sees drafts as well as published records. */
const ALL = { includeDrafts: true };

/** A tree not visited for this long (and not lost) is due a visit. */
export const VISIT_DUE_AFTER_DAYS = 180;

export type DashboardTree = {
  publicId: string;
  species: string;
  locality: string;
  region: string;
  status: TreeStatus;
  lastObservedOn: string | null;
  plantedOn: string;
  projectName: string | null;
};

export type ActivityItem =
  | {
      kind: "visit";
      at: string;
      date: string;
      tree: { publicId: string; species: string };
      condition: TreeStatus;
      recordedBy: string;
      note: string;
    }
  | {
      kind: "status";
      at: string;
      source: StatusChangeSource;
      record:
        | { type: "project"; slug: string; name: string }
        | { type: "tree"; publicId: string; species: string };
      fromStatus: string | null;
      toStatus: string;
      note: string | null;
    };

export async function loadDashboard(db: Database, today: string) {
  const [projectList, treeList, visitRows, changeRows, visits90] = await Promise.all([
    listProjects(db, {}, ALL),
    listTrees(db, {}, ALL),
    db
      .select({
        createdAt: monitoringEvents.createdAt,
        observedOn: monitoringEvents.observedOn,
        condition: monitoringEvents.condition,
        recordedBy: monitoringEvents.recordedBy,
        note: monitoringEvents.note,
        publicId: trees.publicId,
        species: trees.species,
      })
      .from(monitoringEvents)
      .innerJoin(trees, eq(trees.id, monitoringEvents.treeId))
      .orderBy(desc(monitoringEvents.observedOn), desc(monitoringEvents.createdAt))
      .limit(5),
    db
      .select({
        changedAt: statusChanges.changedAt,
        source: statusChanges.source,
        recordType: statusChanges.recordType,
        fromStatus: statusChanges.fromStatus,
        toStatus: statusChanges.toStatus,
        note: statusChanges.note,
        projectSlug: projects.slug,
        projectName: projects.name,
        treePublicId: trees.publicId,
        treeSpecies: trees.species,
      })
      .from(statusChanges)
      .leftJoin(
        projects,
        sql`${statusChanges.recordType} = 'project' AND ${projects.id} = ${statusChanges.recordId}`,
      )
      .leftJoin(
        trees,
        sql`${statusChanges.recordType} = 'tree' AND ${trees.id} = ${statusChanges.recordId}`,
      )
      .orderBy(desc(statusChanges.changedAt))
      .limit(6),
    db
      .select({ n: sql<number>`count(*)` })
      .from(monitoringEvents)
      .where(sql`${monitoringEvents.observedOn} >= date(${today}, '-90 days')`),
  ]);

  const projectsByStatus = Object.fromEntries(PROJECT_STATUSES.map((s) => [s, 0])) as Record<
    ProjectStatus,
    number
  >;
  for (const p of projectList) projectsByStatus[p.status] += 1;
  const treesByStatus = Object.fromEntries(TREE_STATUSES.map((s) => [s, 0])) as Record<
    TreeStatus,
    number
  >;
  for (const t of treeList) treesByStatus[t.status] += 1;

  const toTree = (t: (typeof treeList)[number]): DashboardTree => ({
    publicId: t.publicId,
    species: t.species,
    locality: t.locality,
    region: t.region,
    status: t.status,
    lastObservedOn: t.lastObservedOn,
    plantedOn: t.plantedOn,
    projectName: t.project?.name ?? null,
  });
  const needsAttention = treeList.filter((t) => t.status === "needs_attention").map(toTree);
  const visitDue = treeList
    .filter(
      (t) =>
        t.status !== "lost" &&
        t.status !== "needs_attention" &&
        daysBetween(t.lastObservedOn ?? t.plantedOn, today) > VISIT_DUE_AFTER_DAYS,
    )
    .map(toTree)
    .sort((a, b) =>
      (a.lastObservedOn ?? a.plantedOn).localeCompare(b.lastObservedOn ?? b.plantedOn),
    );
  const pausedProjects = projectList.filter((p) => p.status === "paused");

  const activity: ActivityItem[] = [
    ...visitRows.map((v): ActivityItem => ({
      kind: "visit",
      at: v.createdAt.toISOString(),
      date: v.observedOn,
      tree: { publicId: v.publicId, species: v.species },
      condition: v.condition,
      recordedBy: v.recordedBy,
      note: v.note,
    })),
  ];
  const changes: ActivityItem[] = changeRows.flatMap((c): ActivityItem[] => {
    const record =
      c.recordType === "project" && c.projectSlug && c.projectName
        ? { type: "project" as const, slug: c.projectSlug, name: c.projectName }
        : c.recordType === "tree" && c.treePublicId && c.treeSpecies
          ? { type: "tree" as const, publicId: c.treePublicId, species: c.treeSpecies }
          : null;
    if (!record) return [];
    return [
      {
        kind: "status",
        at: c.changedAt.toISOString(),
        source: c.source,
        record,
        fromStatus: c.fromStatus,
        toStatus: c.toStatus,
        note: c.note,
      },
    ];
  });

  const totalTrees = treeList.length;
  const living = totalTrees - treesByStatus.lost;
  return {
    projects: { total: projectList.length, byStatus: projectsByStatus },
    trees: {
      total: totalTrees,
      byStatus: treesByStatus,
      /** Share of recorded trees not marked lost, as a whole percentage. */
      survival: totalTrees > 0 ? Math.round((living / totalTrees) * 100) : null,
      species: new Set(treeList.map((t) => t.species)).size,
      regions: new Set([...treeList.map((t) => t.region), ...projectList.map((p) => p.region)])
        .size,
    },
    visitsLast90Days: Number(visits90[0]?.n ?? 0),
    needsAttention,
    visitDue,
    pausedProjects,
    recentVisits: activity,
    recentChanges: changes,
  };
}

export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;
