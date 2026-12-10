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

describe("project search", () => {
  it("matches name, summary, locality and region, case-insensitively", async () => {
    expect((await listProjects(db, { query: "TANA" })).map((p) => p.slug)).toEqual([
      "lake-tana-shoreline-buffer",
    ]);
    // "Aleta Wondo" appears only in a locality.
    expect((await listProjects(db, { query: "aleta wondo" })).map((p) => p.slug)).toEqual([
      "sidama-shade-coffee-agroforestry",
    ]);
    expect((await listProjects(db, { query: "Sidama" })).length).toBe(2);
  });

  it("treats LIKE wildcards in the query literally", async () => {
    expect(await listProjects(db, { query: "%" })).toEqual([]);
    expect(await listProjects(db, { query: "_" })).toEqual([]);
  });

  it("combines search with filters", async () => {
    const result = await listProjects(db, { query: "Sidama", category: "climate_education" });
    expect(result.map((p) => p.slug)).toEqual(["hawassa-lakeside-climate-classroom"]);
  });
});

describe("project tree register", () => {
  it("summarises each tree's monitoring visits", async () => {
    const project = await getProjectBySlug(db, "sidama-shade-coffee-agroforestry");
    const register = await listTreesForProject(db, project!.id);
    const featured = register.find((t) => t.publicId === FEATURED_TREE_PUBLIC_ID);
    const seed = SEED_TREES.find((t) => t.publicId === FEATURED_TREE_PUBLIC_ID)!;
    expect(featured?.visitCount).toBe(seed.events.length);
    expect(featured?.lastObservedOn).toBe(seed.events.at(-1)?.observedOn);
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

describe("tree directory filters", () => {
  it("search across ID, species, common name, place, project and planter", async () => {
    const ids = async (query: string) => (await listTrees(db, { query })).map((t) => t.publicId);
    expect(await ids("egx-t-w4nz2a")).toEqual(["EGX-T-W4NZ2A"]);
    expect(await ids("cordia")).toContain("EGX-T-W4NZ2A");
    expect(await ids("Wanza")).toContain("EGX-T-W4NZ2A");
    expect(await ids("Aleta Wondo")).toEqual(
      SEED_TREES.filter((t) => t.locality.includes("Aleta Wondo"))
        .map((t) => t.publicId)
        .sort(),
    );
    expect(await ids("Shade-Coffee")).toHaveLength(
      SEED_TREES.filter((t) => t.projectSlug === "sidama-shade-coffee-agroforestry").length,
    );
    // LIKE wildcards in the query are matched literally.
    expect(await ids("%")).toEqual([]);
    expect(await ids("_")).toEqual([]);
  });

  it("filter by status, region and project together", async () => {
    const lost = await listTrees(db, { status: "lost" });
    expect(lost.map((t) => t.publicId)).toEqual(
      SEED_TREES.filter((t) => t.status === "lost").map((t) => t.publicId),
    );
    const sidama = await listTrees(db, {
      region: "Sidama",
      project: "sidama-shade-coffee-agroforestry",
      status: "healthy",
    });
    expect(sidama.length).toBeGreaterThan(0);
    expect(
      sidama.every(
        (t) =>
          t.region === "Sidama" &&
          t.status === "healthy" &&
          t.project?.slug === "sidama-shade-coffee-agroforestry",
      ),
    ).toBe(true);
    expect(await listTrees(db, { region: "Tigray" })).toEqual([]);
    expect(await listTrees(db, { project: "no-such-project" })).toEqual([]);
  });

  it("keep visit counts correct when filtered", async () => {
    const [tree] = await listTrees(db, { query: "EGX-T-W4NZ2A" });
    const profile = await getTreeProfile(db, "EGX-T-W4NZ2A");
    expect(tree?.visitCount).toBe(profile?.events.length);
    expect(tree?.lastObservedOn).toBe(profile?.events.at(-1)?.observedOn);
  });
});
