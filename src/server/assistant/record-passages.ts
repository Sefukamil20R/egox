import "server-only";
import { formatCalendarDate, todayCalendarDate } from "@/domain/calendar-date";
import { PROJECT_CATEGORY_INFO, PROJECT_STATUS_INFO } from "@/domain/project";
import type { MonitoringEvent, ProjectSummary, TreeListItem } from "@/domain/records";
import { TREE_STATUS_INFO } from "@/domain/tree";
import type { Database } from "@/server/db/connection";
import { listProjects } from "@/server/repositories/projects";
import { listMonitoringEvents, listTrees } from "@/server/repositories/trees";
import { makePassage, type Passage } from "./passages";

/**
 * Passages written from the live project and tree records at question time, so
 * answers always match what the directory, map and profiles show.
 */

export function projectPassage(
  project: ProjectSummary,
  treeIds: string[],
  today: string = todayCalendarDate(),
): Passage {
  const status = PROJECT_STATUS_INFO[project.status];
  const parts = [
    `${project.name} is a ${PROJECT_CATEGORY_INFO[project.category].label.toLowerCase()} project at ${project.locality}, in the ${project.region} region of Ethiopia.`,
    `Its status is ${status.label.toLowerCase()}. ${status.description}`,
    project.startDate
      ? `Work ${project.startDate > today ? "is scheduled to start" : "started"} on ${formatCalendarDate(project.startDate)}.`
      : null,
    project.endDate
      ? `Work ${project.endDate > today ? "is scheduled to end" : "ended"} on ${formatCalendarDate(project.endDate)}.`
      : null,
    project.summary,
    project.description.replace(/\s+/g, " "),
    treeIds.length > 0
      ? `It has ${treeIds.length} tree ${treeIds.length === 1 ? "record" : "records"}: ${treeIds.join(", ")}.`
      : "It has no tree records.",
  ];
  return makePassage(`project:${project.slug}`, parts.filter(Boolean).join(" "), {
    id: `project:${project.slug}`,
    kind: "project",
    title: project.name,
    publisher: "E-GOX project record",
    section: `${status.label} · ${project.region}`,
    href: `/projects/${project.slug}`,
    url: null,
  });
}

export function treePassage(tree: TreeListItem, events: MonitoringEvent[]): Passage {
  const status = TREE_STATUS_INFO[tree.status];
  const name = tree.commonName ? `${tree.species} (${tree.commonName})` : tree.species;
  const visits = [...events].reverse();
  const latest = visits[0];
  const parts = [
    `Tree ${tree.publicId} is a ${name} planted on ${formatCalendarDate(tree.plantedOn)} at ${tree.locality}, in the ${tree.region} region, by ${tree.contributorName}.`,
    tree.project ? `It belongs to the project ${tree.project.name}.` : null,
    `Its status is ${status.label.toLowerCase()}. ${status.description}`,
    latest
      ? `It has ${visits.length} monitoring ${visits.length === 1 ? "visit" : "visits"}. The latest, on ${formatCalendarDate(latest.observedOn)} (${TREE_STATUS_INFO[latest.condition].label.toLowerCase()}), recorded: ${latest.note}`
      : "It has no monitoring visits yet.",
    ...visits
      .slice(1, 3)
      .map(
        (e) =>
          `On ${formatCalendarDate(e.observedOn)} (${TREE_STATUS_INFO[e.condition].label.toLowerCase()}): ${e.note}`,
      ),
  ];
  return makePassage(`tree:${tree.publicId}`, parts.filter(Boolean).join(" "), {
    id: `tree:${tree.publicId}`,
    kind: "tree",
    title: `${tree.species} · ${tree.publicId}`,
    publisher: "E-GOX tree record",
    section: `${status.label} · ${tree.locality}`,
    href: `/trees/${tree.publicId}`,
    url: null,
  });
}

export async function recordPassages(db: Database): Promise<Passage[]> {
  const [projects, trees, events] = await Promise.all([
    listProjects(db),
    listTrees(db),
    listMonitoringEvents(db),
  ]);
  const eventsByTree = Map.groupBy(events, (e) => e.treeId);
  const treeIdsByProject = Map.groupBy(
    trees.filter((t) => t.projectId),
    (t) => t.projectId ?? "",
  );
  return [
    ...projects.map((p) =>
      projectPassage(
        p,
        (treeIdsByProject.get(p.id) ?? []).map((t) => t.publicId),
      ),
    ),
    ...trees.map((t) => treePassage(t, eventsByTree.get(t.id) ?? [])),
  ];
}
