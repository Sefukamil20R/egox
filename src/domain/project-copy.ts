/**
 * Plain-language descriptions derived from project records. Kept here, not in
 * components, so the wording rules are tested and identical on every page.
 */
import { formatCalendarDate } from "./calendar-date";
import type { ProjectCategory, ProjectStatus } from "./project";

type ProjectFacts = {
  category: ProjectCategory;
  status: ProjectStatus;
  startDate: string | null;
  endDate: string | null;
};

/** Categories whose work supports planting without planting trees of its own. */
const NON_PLANTING_CATEGORIES: readonly ProjectCategory[] = ["clean_energy", "climate_education"];

export function plantsTrees(category: ProjectCategory): boolean {
  return !NON_PLANTING_CATEGORIES.includes(category);
}

/** Short line for cards, e.g. "4 trees recorded" or "No tree planting". */
export function treeCountLabel(project: ProjectFacts, treeCount: number): string {
  if (treeCount > 0) return `${treeCount} ${treeCount === 1 ? "tree" : "trees"} recorded`;
  if (!plantsTrees(project.category)) return "No tree planting";
  if (project.status === "planned") return "Planting not yet started";
  return "No trees recorded yet";
}

/** Sentence explaining an empty tree register on a project page. */
export function emptyTreeRegisterMessage(project: ProjectFacts, today: string): string {
  if (!plantsTrees(project.category)) {
    return "This project supports environmental work without planting trees of its own, so it has no tree records.";
  }
  if (project.startDate && project.startDate > today) {
    return `No trees have been planted yet. Planting is scheduled to begin on ${formatCalendarDate(project.startDate)}.`;
  }
  return "No trees have been recorded for this project yet.";
}

/** Start and end of the project, phrased relative to today. */
export function projectTimeline(
  project: ProjectFacts,
  today: string,
): { term: string; value: string }[] {
  const rows: { term: string; value: string }[] = [];
  if (project.startDate) {
    rows.push({
      term: project.startDate > today ? "Scheduled start" : "Started",
      value: formatCalendarDate(project.startDate),
    });
  }
  if (project.endDate) {
    rows.push({
      term: project.endDate > today ? "Scheduled end" : "Ended",
      value: formatCalendarDate(project.endDate),
    });
  }
  return rows;
}

/**
 * When the work began, for one-line summaries: "since Jun 2024", or "starts Jul
 * 2027" while the start date is still ahead. Null when no start is recorded.
 */
export function projectStartLabel(
  project: Pick<ProjectFacts, "startDate">,
  today: string,
): string | null {
  if (!project.startDate) return null;
  const month = formatCalendarDate(project.startDate, "month");
  return project.startDate > today ? `starts ${month}` : `since ${month}`;
}
