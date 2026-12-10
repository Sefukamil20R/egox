/**
 * Coherence rules for the illustrative dataset (IMPLEMENTATION_PLAN.md §7.4).
 * These keep the sample story believable and internally consistent.
 */
import { describe, expect, it } from "vitest";
import { HOME_FEATURES } from "@/config/editorial";
import { isTreePublicId } from "@/domain/identifiers";
import { distanceKm } from "@/domain/geo";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/domain/project";
import { monitoringEventInputSchema, projectInputSchema, treeInputSchema } from "@/domain/schemas";
import {
  FEATURED_TREE_PUBLIC_ID,
  SEED_PROJECTS,
  SEED_REFERENCE_DATE,
  SEED_STATUS_CHANGES,
  SEED_TREES,
} from "./seed-data";

const projectBySlug = new Map(SEED_PROJECTS.map((p) => [p.slug, p]));

describe("seed data", () => {
  it("passes the same validation as admin input", () => {
    for (const { slug: _slug, ...project } of SEED_PROJECTS) {
      expect(() => projectInputSchema.parse(project), project.name).not.toThrow();
    }
    for (const { publicId, projectSlug: _p, events, ...tree } of SEED_TREES) {
      expect(() => treeInputSchema.parse(tree), publicId).not.toThrow();
      for (const event of events) {
        expect(() => monitoringEventInputSchema.parse(event), publicId).not.toThrow();
      }
    }
  });

  it("has unique, well-formed slugs and public IDs", () => {
    const slugs = SEED_PROJECTS.map((p) => p.slug);
    const ids = SEED_TREES.map((t) => t.publicId);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(isTreePublicId(id), id).toBe(true);
  });

  it("represents every category and every project status", () => {
    expect(new Set(SEED_PROJECTS.map((p) => p.category))).toEqual(new Set(PROJECT_CATEGORIES));
    expect(new Set(SEED_PROJECTS.map((p) => p.status))).toEqual(new Set(PROJECT_STATUSES));
  });

  it("gives planned projects no trees", () => {
    for (const tree of SEED_TREES) {
      expect(projectBySlug.get(tree.projectSlug)?.status, tree.publicId).not.toBe("planned");
    }
  });

  it("places each tree in its project's region, within 5 km of the project", () => {
    for (const tree of SEED_TREES) {
      const project = projectBySlug.get(tree.projectSlug);
      expect(project, tree.publicId).toBeDefined();
      expect(tree.region).toBe(project!.region);
      expect(distanceKm(tree, project!), tree.publicId).toBeLessThan(5);
    }
  });

  it("plants trees on or after their project starts", () => {
    for (const tree of SEED_TREES) {
      const start = projectBySlug.get(tree.projectSlug)!.startDate!;
      expect(tree.plantedOn >= start, tree.publicId).toBe(true);
    }
  });

  describe("monitoring histories", () => {
    it.each(SEED_TREES.map((t) => [t.publicId, t] as const))(
      "%s starts at planting, is chronological, ends before the reference date and matches the status",
      (_id, tree) => {
        const dates = tree.events.map((e) => e.observedOn);
        expect(tree.events[0]).toMatchObject({ observedOn: tree.plantedOn, condition: "planted" });
        expect([...dates].sort()).toEqual(dates);
        expect(new Set(dates).size).toBe(dates.length);
        expect(dates.at(-1)! <= SEED_REFERENCE_DATE).toBe(true);
        expect(tree.events.at(-1)!.condition).toBe(tree.status);
      },
    );

    it("never records a lost tree recovering", () => {
      for (const tree of SEED_TREES) {
        const lostAt = tree.events.findIndex((e) => e.condition === "lost");
        if (lostAt >= 0) expect(lostAt, tree.publicId).toBe(tree.events.length - 1);
      }
    });
  });

  it("keeps status history consistent with current statuses and monitoring", () => {
    for (const change of SEED_STATUS_CHANGES) {
      if (change.record.type === "project") {
        const { slug } = change.record;
        expect(projectBySlug.get(slug)?.status, slug).toBe(change.toStatus);
      } else {
        const { publicId } = change.record;
        const tree = SEED_TREES.find((t) => t.publicId === publicId);
        expect(tree?.status, publicId).toBe(change.toStatus);
        // The change is backed by a monitoring observation on the same day.
        expect(
          tree?.events.some(
            (e) => e.observedOn === change.changedOn && e.condition === change.toStatus,
          ),
        ).toBe(true);
      }
    }
  });

  it("features a tree with a rich, healthy history for the QR walkthrough", () => {
    const featured = SEED_TREES.find((t) => t.publicId === FEATURED_TREE_PUBLIC_ID);
    expect(featured?.status).toBe("healthy");
    expect(featured?.events.length).toBeGreaterThanOrEqual(5);
  });

  it("contains every record the home page features", () => {
    const slugs = SEED_PROJECTS.map((p) => p.slug);
    expect(slugs).toContain(HOME_FEATURES.leadProjectSlug);
    for (const slug of HOME_FEATURES.supportingProjectSlugs) expect(slugs).toContain(slug);
    expect(SEED_TREES.map((t) => t.publicId)).toContain(HOME_FEATURES.recordTreePublicId);
    // Together, the featured projects show every project status.
    const featured = [HOME_FEATURES.leadProjectSlug, ...HOME_FEATURES.supportingProjectSlugs];
    const statuses = new Set(
      featured.map((slug) => SEED_PROJECTS.find((p) => p.slug === slug)?.status),
    );
    expect(statuses.size).toBe(4);
  });
});
