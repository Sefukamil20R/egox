import "server-only";
import { ETHIOPIA_REGIONS } from "@/config/ethiopia";
import type { TreeListItem } from "@/domain/records";
import { TREE_STATUSES, type TreeStatus } from "@/domain/tree";
import type { TreeFacets, TreeFilters } from "@/domain/tree-filters";
import { getDb } from "@/server/db";
import { visitRings, type VisitRing } from "@/domain/visit-rings";
import { listMonitoringEvents, listTrees } from "@/server/repositories/trees";

function without(filters: TreeFilters, key: keyof TreeFilters): TreeFilters {
  const { [key]: _removed, ...rest } = filters;
  return rest;
}

/**
 * Everything the tree directory shows for a set of filters: the matching
 * trees, the total, and per-option counts. Each facet counts the trees that
 * would match if only that facet changed. Options with no trees are left out
 * unless selected.
 */
export async function loadTreeDirectory(filters: TreeFilters) {
  const db = await getDb();
  const [results, all, byStatus, byRegion, byProject, events] = await Promise.all([
    listTrees(db, filters),
    listTrees(db),
    listTrees(db, without(filters, "status")),
    listTrees(db, without(filters, "region")),
    listTrees(db, without(filters, "project")),
    listMonitoringEvents(db),
  ]);
  // Each listed tree's visit rings, for the small mark beside its name.
  const rings: Record<string, VisitRing[]> = {};
  for (const tree of results) {
    rings[tree.publicId] = visitRings(
      tree.plantedOn,
      events.filter((event) => event.treeId === tree.id),
    );
  }

  const status = Object.fromEntries(TREE_STATUSES.map((key) => [key, 0])) as Record<
    TreeStatus,
    number
  >;
  for (const tree of byStatus) status[tree.status] += 1;

  const regionCounts = new Map<string, number>();
  for (const tree of byRegion)
    regionCounts.set(tree.region, (regionCounts.get(tree.region) ?? 0) + 1);
  const region = ETHIOPIA_REGIONS.filter(
    (name) => regionCounts.has(name) || name === filters.region,
  ).map((name): [string, number] => [name, regionCounts.get(name) ?? 0]);

  // Projects come from every tree, so a selected project stays listed at zero.
  const names = new Map<string, string>();
  for (const tree of all) if (tree.project) names.set(tree.project.slug, tree.project.name);
  const projectCounts = new Map<string, number>();
  for (const tree of byProject) {
    if (tree.project)
      projectCounts.set(tree.project.slug, (projectCounts.get(tree.project.slug) ?? 0) + 1);
  }
  const project = [...names]
    .map(([slug, name]) => ({ slug, name, count: projectCounts.get(slug) ?? 0 }))
    .filter((option) => option.count > 0 || option.slug === filters.project)
    .sort((a, b) => a.name.localeCompare(b.name));

  const facets: TreeFacets = { status, region, project };
  // Condition of every tree, whatever the filters: the directory's overview.
  const conditionTotals = Object.fromEntries(
    TREE_STATUSES.map((key) => [key, all.filter((tree) => tree.status === key).length]),
  ) as Record<TreeStatus, number>;
  return {
    results,
    rings,
    total: all.length,
    conditionTotals,
    speciesCount: new Set(all.map((t) => t.species)).size,
    facets,
  };
}

export type { TreeListItem };
