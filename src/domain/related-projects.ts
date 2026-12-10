import { distanceKm } from "./geo";
import type { Project } from "./records";

/**
 * Chooses related projects for a project page. Relevance is explainable:
 * sharing a category counts most, sharing a region next, and remaining ties go
 * to the geographically nearest project.
 */
export function rankRelatedProjects<T extends Project>(
  project: Project,
  candidates: T[],
  limit = 3,
): T[] {
  return candidates
    .filter((candidate) => candidate.id !== project.id)
    .map((candidate) => ({
      candidate,
      score:
        (candidate.category === project.category ? 2 : 0) +
        (candidate.region === project.region ? 1 : 0),
      distance: distanceKm(project, candidate),
    }))
    .sort((a, b) => b.score - a.score || a.distance - b.distance)
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}
