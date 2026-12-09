/**
 * Repository integration tests against a real, temporary libSQL database file
 * (migrated and seeded exactly as in development). No mocks.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "@/server/db/connection";
import { seedDatabase } from "@/server/db/seed";
import { FEATURED_TREE_PUBLIC_ID, SEED_PROJECTS, SEED_TREES } from "@/server/db/seed-data";
import { createSeededTestDatabase } from "../../../tests/setup/test-database";
import { getProjectBySlug, listProjects } from "./projects";
import { listStatusChanges } from "./status-changes";
import { getTreeProfile, listTrees, listTreesForProject } from "./trees";

let db: Database;

beforeAll(async () => {
  db = await createSeededTestDatabase();
});

afterAll(() => db.close());

describe("projects repository", () => {
  it("lists every seeded project with correct tree counts", async () => {
    const projects = await listProjects(db);
    expect(projects).toHaveLength(SEED_PROJECTS.length);

    const sidama = projects.find((p) => p.slug === "sidama-shade-coffee-agroforestry");
    expect(sidama?.treeCount).toBe(
      SEED_TREES.filter((t) => t.projectSlug === "sidama-shade-coffee-agroforestry").length,
    );
    expect(projects.find((p) => p.slug === "lake-tana-shoreline-buffer")?.treeCount).toBe(0);
  });

  it("filters by category, status and region together", async () => {
    const result = await listProjects(db, { category: "agroforestry", status: "in_progress" });
    expect(result.map((p) => p.slug).sort()).toEqual([
      "konso-terrace-moringa-belt",
      "sidama-shade-coffee-agroforestry",
    ]);
    expect(await listProjects(db, { region: "Tigray" })).toEqual([]);
  });

  it("resolves a project by slug and returns null for unknown slugs", async () => {
    const project = await getProjectBySlug(db, "entoto-ridge-native-canopy");
    expect(project).toMatchObject({ region: "Addis Ababa", category: "reforestation" });
    expect(typeof project?.createdAt).toBe("string");
    expect(await getProjectBySlug(db, "does-not-exist")).toBeNull();
  });
});

describe("trees repository", () => {
  it("returns the full public profile with chronological monitoring history", async () => {
    const profile = await getTreeProfile(db, FEATURED_TREE_PUBLIC_ID);
    expect(profile).toMatchObject({
      species: "Cordia africana",
      plantedOn: "2024-06-28",
      contributorName: "Wanza Grove Youth Circle",
      project: { slug: "sidama-shade-coffee-agroforestry", status: "in_progress" },
    });
    const dates = profile!.events.map((e) => e.observedOn);
    expect(dates).toEqual([...dates].sort());
    expect(profile!.events.at(-1)?.condition).toBe(profile!.status);
  });

  it("returns null for an unknown public ID", async () => {
    expect(await getTreeProfile(db, "EGX-T-000000")).toBeNull();
  });

  it("lists trees with their project and per project", async () => {
    const all = await listTrees(db);
    expect(all).toHaveLength(SEED_TREES.length);
    expect(all.every((t) => t.project !== null)).toBe(true);

    const entoto = await getProjectBySlug(db, "entoto-ridge-native-canopy");
    const entotoTrees = await listTreesForProject(db, entoto!.id);
    expect(entotoTrees.map((t) => t.plantedOn)).toEqual(
      [...entotoTrees.map((t) => t.plantedOn)].sort(),
    );
  });
});

describe("status changes repository", () => {
  it("returns a record's change log, newest first", async () => {
    const project = await getProjectBySlug(db, "rift-valley-faidherbia-parkland");
    const changes = await listStatusChanges(db, { type: "project", id: project!.id });
    expect(changes).toHaveLength(1);
    expect(changes[0]).toMatchObject({ fromStatus: "in_progress", toStatus: "paused" });
  });
});

describe("database integrity", () => {
  it("rejects invalid statuses at the database level", async () => {
    await expect(
      db.$client.execute(
        "UPDATE projects SET status = 'archived' WHERE slug = 'entoto-ridge-native-canopy'",
      ),
    ).rejects.toThrow(/CHECK constraint failed/);
  });

  it("reseeding is repeatable and leaves exactly one copy of the data", async () => {
    await seedDatabase(db);
    expect(await listProjects(db)).toHaveLength(SEED_PROJECTS.length);
    expect(await listTrees(db)).toHaveLength(SEED_TREES.length);
  });
});
