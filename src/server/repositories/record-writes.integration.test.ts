/**
 * The dashboard's write paths against a real, migrated and seeded database:
 * transactions, status history, the tree-status rule, stale-edit protection
 * and server-side validation. No mocks.
 */
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { todayCalendarDate } from "@/domain/calendar-date";
import { TREE_PUBLIC_ID_PATTERN } from "@/domain/identifiers";
import type { ProjectInput } from "@/domain/schemas";
import {
  changeProjectStatus,
  correctTree,
  recordVisit,
  saveNewProject,
  saveNewTree,
  saveProject,
  saveTree,
} from "@/server/admin/records";
import type { Database } from "@/server/db/connection";
import { monitoringEvents, statusChanges } from "@/server/db/schema";
import { FEATURED_TREE_PUBLIC_ID, SEED_PROJECTS, SEED_TREES } from "@/server/db/seed-data";
import { createSeededTestDatabase } from "../../../tests/setup/test-database";
import { loadDashboard } from "./dashboard";
import { RecordRuleError, StaleRecordError } from "./errors";
import { getProjectBySlug, listProjects } from "./projects";
import {
  addMonitoringVisit,
  correctTreeStatus,
  createProject,
  deleteMonitoringVisit,
  deleteProject,
  deleteTree,
  removeTreeFromProject,
  createTree,
  setProjectStatus,
  updateMonitoringVisit,
  updateProject,
  updateTree,
} from "./record-writes";
import { listRecordEdits, listStatusChanges } from "./status-changes";
import { getTreeProfile } from "./trees";

let db: Database;
// Corrections are dated by the clock, so visits in these tests use the real date too.
const TODAY = todayCalendarDate();

beforeAll(async () => {
  db = await createSeededTestDatabase();
});
afterAll(() => db.close());

const newProject: ProjectInput = {
  name: "Bale Mountains Seed Network",
  summary: "Collecting and raising native seed for highland planting groups in the Bale area.",
  description:
    "A seed network that gathers native highland seed, raises seedlings in two community nurseries and supplies local planting groups.",
  category: "reforestation",
  status: "planned",
  region: "Oromia",
  locality: "Dinsho, Bale",
  latitude: 7.1,
  longitude: 39.78,
  startDate: "2027-01-15",
};

async function project(slug: string) {
  const found = await getProjectBySlug(db, slug);
  if (!found) throw new Error(`missing ${slug}`);
  return found;
}

async function tree(publicId: string) {
  const found = await getTreeProfile(db, publicId);
  if (!found) throw new Error(`missing ${publicId}`);
  return found;
}

const asFields = (values: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(values).map(([k, v]) => [k, v === undefined || v === null ? "" : String(v)]),
  );

describe("projects", () => {
  it("creates a project with a unique slug and logs its first status", async () => {
    const first = await createProject(db, newProject);
    const second = await createProject(db, newProject);
    expect(first.slug).toBe("bale-mountains-seed-network");
    expect(second.slug).toBe("bale-mountains-seed-network-2");
    const changes = await listStatusChanges(db, { type: "project", id: first.id });
    expect(changes).toMatchObject([{ source: "created", fromStatus: null, toStatus: "planned" }]);
    expect((await listProjects(db)).length).toBe(SEED_PROJECTS.length + 2);
  });

  it("saves edits with their changed fields, keeps the slug, and refuses stale revisions", async () => {
    const before = await project("bale-mountains-seed-network");
    const { status: _status, ...details } = newProject;
    const result = await updateProject(db, before.slug, before.updatedAt, {
      ...details,
      name: "Bale Highlands Seed Network",
      locality: "Dinsho",
    });
    expect(result.fields).toEqual(["name", "locality"]);
    const after = await project("bale-mountains-seed-network");
    expect(after.name).toBe("Bale Highlands Seed Network");
    expect((await listRecordEdits(db, { type: "project", id: after.id }))[0]?.fields).toEqual([
      "name",
      "locality",
    ]);
    await expect(updateProject(db, before.slug, before.updatedAt, details)).rejects.toBeInstanceOf(
      StaleRecordError,
    );
  });

  it("does not log an edit when nothing changed", async () => {
    const current = await project("bale-mountains-seed-network-2");
    const { status: _status, ...details } = newProject;
    expect((await updateProject(db, current.slug, current.updatedAt, details)).fields).toEqual([]);
    expect(await listRecordEdits(db, { type: "project", id: current.id })).toEqual([]);
  });

  it("changes status with a note in one step, and refuses a no-op", async () => {
    const current = await project("bale-mountains-seed-network-2");
    await setProjectStatus(db, current.slug, current.updatedAt, {
      status: "in_progress",
      note: "Nursery beds prepared.",
    });
    const changes = await listStatusChanges(db, { type: "project", id: current.id });
    expect(changes[0]).toMatchObject({
      source: "update",
      fromStatus: "planned",
      toStatus: "in_progress",
      note: "Nursery beds prepared.",
    });
    const fresh = await project(current.slug);
    await expect(
      setProjectStatus(db, fresh.slug, fresh.updatedAt, { status: "in_progress" }),
    ).rejects.toBeInstanceOf(RecordRuleError);
  });

  it("rolls back the status when the history entry cannot be written", async () => {
    const current = await project("bale-mountains-seed-network-2");
    await expect(
      // An invalid status reaches the database only if validation is bypassed; the CHECK rejects it.
      setProjectStatus(db, current.slug, current.updatedAt, { status: "archived" as never }),
    ).rejects.toThrow();
    expect((await project(current.slug)).status).toBe("in_progress");
  });
});

describe("trees", () => {
  it("registers a tree with a new public ID and a 'created' history entry", async () => {
    const entoto = await project("entoto-ridge-native-canopy");
    const created = await createTree(
      db,
      {
        projectId: entoto.id,
        species: "Hagenia abyssinica",
        commonName: "Kosso",
        plantedOn: "2026-07-20",
        region: "Addis Ababa",
        locality: "Upper slope, Entoto hills",
        latitude: 9.09,
        longitude: 38.76,
        contributorName: "Entoto Morning Planters",
        status: "planted",
      },
      TODAY,
    );
    expect(created.publicId).toMatch(TREE_PUBLIC_ID_PATTERN);
    expect(await listStatusChanges(db, { type: "tree", id: created.id })).toMatchObject([
      { source: "created", toStatus: "planted" },
    ]);
  });

  it("refuses a planting date after the first visit", async () => {
    const featured = await tree(FEATURED_TREE_PUBLIC_ID);
    expect(featured.events[0]!.observedOn < "2026-12-01").toBe(true);
    await expect(
      updateTree(db, featured.publicId, featured.updatedAt, {
        ...featured,
        projectId: featured.projectId ?? undefined,
        commonName: featured.commonName ?? undefined,
        // Any date after the first visit (and not in the future) is refused.
        plantedOn: "2026-12-01",
      }),
    ).rejects.toMatchObject({ field: "plantedOn" });
  });

  it("follows the latest visit and never lets a backdated visit overwrite it", async () => {
    const featured = await tree(FEATURED_TREE_PUBLIC_ID);
    expect(featured.status).toBe("healthy");
    const latest = featured.events.at(-1)!.observedOn;

    const newer = await addMonitoringVisit(
      db,
      featured.publicId,
      {
        observedOn: TODAY,
        condition: "needs_attention",
        note: "Bark damage near the base.",
        recordedBy: "Wanza Grove Youth Circle",
      },
      TODAY,
    );
    expect(newer.outcome).toEqual({ applied: true, from: "healthy", to: "needs_attention" });

    const older = await addMonitoringVisit(
      db,
      featured.publicId,
      {
        observedOn: latest,
        condition: "healthy",
        note: "Late entry from an earlier check.",
        recordedBy: "Wanza Grove Youth Circle",
      },
      TODAY,
    );
    expect(older.outcome).toEqual({
      applied: false,
      status: "needs_attention",
      newerBasis: "visit",
      newerDate: TODAY,
    });
    const after = await tree(featured.publicId);
    expect(after.status).toBe("needs_attention");
    expect(after.events).toHaveLength(featured.events.length + 2);
    const visitChanges = (await listStatusChanges(db, { type: "tree", id: after.id })).filter(
      (c) =>
        c.source === "visit" && c.changedAt.startsWith("2026") && c.toStatus === "needs_attention",
    );
    expect(visitChanges.length).toBeGreaterThan(0);
  });

  it("re-derives the status when the latest visit is edited to an earlier date", async () => {
    const featured = await tree(FEATURED_TREE_PUBLIC_ID);
    const todayVisit = featured.events.find((e) => e.observedOn === TODAY)!;
    await updateMonitoringVisit(
      db,
      featured.publicId,
      todayVisit.id,
      { ...todayVisit, observedOn: "2025-01-05" },
      TODAY,
    );
    // The previous latest visit (healthy) is the newest information again.
    expect((await tree(featured.publicId)).status).toBe("healthy");
  });

  it("keeps a correction above older visits, and lets a same-day visit replace it", async () => {
    const featured = await tree(FEATURED_TREE_PUBLIC_ID);
    await correctTreeStatus(db, featured.publicId, featured.updatedAt, {
      status: "lost",
      note: "Reported cut down by the landowner.",
    });
    const older = await addMonitoringVisit(
      db,
      featured.publicId,
      {
        observedOn: "2026-11-01",
        condition: "healthy",
        note: "Earlier check entered late.",
        recordedBy: "Field team",
      },
      TODAY,
    );
    expect(older.outcome).toMatchObject({
      applied: false,
      newerBasis: "correction",
      status: "lost",
    });
    expect((await tree(featured.publicId)).status).toBe("lost");

    const sameDay = await addMonitoringVisit(
      db,
      featured.publicId,
      {
        observedOn: TODAY,
        condition: "establishing",
        note: "Coppice regrowth found at the stump.",
        recordedBy: "Field team",
      },
      TODAY,
    );
    expect(sameDay.outcome).toMatchObject({ applied: true, to: "establishing" });
  });

  it("keeps a correction made after a same-day visit", async () => {
    const other = await tree(SEED_TREES[1]!.publicId);
    await addMonitoringVisit(
      db,
      other.publicId,
      {
        observedOn: TODAY,
        condition: "healthy",
        note: "Morning check, all well.",
        recordedBy: "Field team",
      },
      TODAY,
    );
    const fresh = await tree(other.publicId);
    await correctTreeStatus(db, fresh.publicId, fresh.updatedAt, {
      status: "lost",
      note: "Felled in the afternoon; reported by a neighbour.",
    });
    expect((await tree(other.publicId)).status).toBe("lost");
    // A later edit to the morning visit does not bring the old status back.
    const morning = (await tree(other.publicId)).events.find((e) => e.observedOn === TODAY)!;
    const edited = await updateMonitoringVisit(
      db,
      other.publicId,
      morning.id,
      { ...morning, note: "Morning check, all well (corrected note)." },
      TODAY,
    );
    expect(edited.outcome).toMatchObject({ applied: false, newerBasis: "correction" });
    expect((await tree(other.publicId)).status).toBe("lost");
  });

  it("rejects visits before planting or in the future, writing nothing", async () => {
    const featured = await tree(FEATURED_TREE_PUBLIC_ID);
    const count = featured.events.length;
    await expect(
      addMonitoringVisit(
        db,
        featured.publicId,
        {
          observedOn: "2020-01-01",
          condition: "healthy",
          note: "Too early.",
          recordedBy: "Field team",
        },
        TODAY,
      ),
    ).rejects.toMatchObject({ field: "observedOn" });
    await expect(
      addMonitoringVisit(
        db,
        featured.publicId,
        {
          observedOn: "2027-01-01",
          condition: "healthy",
          note: "Too late.",
          recordedBy: "Field team",
        },
        TODAY,
      ),
    ).rejects.toMatchObject({ field: "observedOn" });
    expect((await tree(featured.publicId)).events).toHaveLength(count);
  });

  it("writes a visit and its status change together or not at all", async () => {
    const featured = await tree(FEATURED_TREE_PUBLIC_ID);
    const changesBefore = (await db.select().from(statusChanges)).length;
    await expect(
      addMonitoringVisit(
        db,
        featured.publicId,
        {
          observedOn: TODAY,
          condition: "dead" as never,
          note: "Invalid condition.",
          recordedBy: "Field team",
        },
        TODAY,
      ),
    ).rejects.toThrow();
    expect(
      (await db.select().from(monitoringEvents).where(eq(monitoringEvents.treeId, featured.id)))
        .length,
    ).toBe(featured.events.length);
    expect((await db.select().from(statusChanges)).length).toBe(changesBefore);
  });
});

describe("form validation on the server", () => {
  it("rejects coordinates outside the named region and malformed numbers", async () => {
    const wrongRegion = await saveNewProject(db, asFields({ ...newProject, region: "Sidama" }));
    expect(wrongRegion).toMatchObject({
      ok: false,
      errors: { location: "These coordinates are in Oromia, not Sidama." },
    });
    const malformed = await saveNewProject(db, asFields({ ...newProject, latitude: "7,1" }));
    expect(malformed).toMatchObject({ ok: false, errors: { latitude: expect.any(String) } });
  });

  it("reports stale edits and missing revisions instead of overwriting", async () => {
    const current = await project("entoto-ridge-native-canopy");
    const fields = asFields({ ...current, revision: "2020-01-01T00:00:00.000Z" });
    expect(await saveProject(db, current.slug, fields)).toMatchObject({ ok: false, stale: true });
    expect(await saveProject(db, current.slug, { ...fields, revision: "" })).toMatchObject({
      ok: false,
      stale: true,
    });
    expect(
      await changeProjectStatus(db, current.slug, {
        status: "paused",
        revision: current.updatedAt,
      }),
    ).toMatchObject({ ok: true });
  });

  it("requires a reason for a tree correction and an existing project for a new tree", async () => {
    const featured = await tree(SEED_TREES[0]!.publicId);
    expect(
      await correctTree(db, featured.publicId, {
        status: "lost",
        note: "",
        revision: featured.updatedAt,
      }),
    ).toMatchObject({
      ok: false,
      errors: { note: expect.any(String) },
    });
    const created = await saveNewTree(
      db,
      asFields({
        projectId: "not-a-project",
        species: "Cordia africana",
        plantedOn: "2026-06-01",
        region: "Sidama",
        locality: "Aleta Wondo",
        latitude: 6.6,
        longitude: 38.42,
        contributorName: "Field team",
        status: "planted",
      }),
    );
    expect(created).toMatchObject({ ok: false, errors: { projectId: expect.any(String) } });
  });

  it("explains a backdated visit in plain words", async () => {
    const featured = await tree(SEED_TREES[0]!.publicId);
    const result = await recordVisit(
      db,
      featured.publicId,
      asFields({
        observedOn: featured.events[0]!.observedOn,
        condition: "lost",
        note: "Late entry of an early check.",
        recordedBy: "Field team",
      }),
    );
    expect(result).toMatchObject({
      ok: true,
      message: expect.stringMatching(/dated before the latest visit .* does not change/),
    });
    const edited = await saveTree(
      db,
      featured.publicId,
      asFields({ ...featured, revision: featured.updatedAt }),
    );
    // The backdated visit left the tree record untouched, so the open form is still current.
    expect(edited).toMatchObject({ ok: true, message: "No changes to save." });
  });
});

describe("deletion", () => {
  it("deletes a project and its history but keeps its trees, detached", async () => {
    const fresh = await createSeededTestDatabase();
    const sidama = await getProjectBySlug(fresh, "sidama-shade-coffee-agroforestry");
    const result = await deleteProject(fresh, sidama!.slug, sidama!.updatedAt);
    expect(result.detachedTrees).toBe(
      SEED_TREES.filter((t) => t.projectSlug === "sidama-shade-coffee-agroforestry").length,
    );
    expect(await getProjectBySlug(fresh, sidama!.slug)).toBeNull();
    expect(await listStatusChanges(fresh, { type: "project", id: sidama!.id })).toEqual([]);
    const kept = await getTreeProfile(fresh, FEATURED_TREE_PUBLIC_ID);
    expect(kept?.projectId).toBeNull();
    expect(kept?.events.length).toBeGreaterThan(0);
    expect((await listRecordEdits(fresh, { type: "tree", id: kept!.id }))[0]?.fields).toEqual([
      "projectId",
    ]);
    fresh.close();
  });

  it("refuses to delete a project from a stale page", async () => {
    const fresh = await createSeededTestDatabase();
    await expect(
      deleteProject(fresh, "entoto-ridge-native-canopy", "2020-01-01T00:00:00.000Z"),
    ).rejects.toBeInstanceOf(StaleRecordError);
    expect(await getProjectBySlug(fresh, "entoto-ridge-native-canopy")).not.toBeNull();
    fresh.close();
  });

  it("deletes a tree with its visits and history", async () => {
    const fresh = await createSeededTestDatabase();
    const target = await getTreeProfile(fresh, "EGX-T-H4G9WX");
    await deleteTree(fresh, target!.publicId, target!.updatedAt);
    expect(await getTreeProfile(fresh, target!.publicId)).toBeNull();
    expect(
      await fresh.select().from(monitoringEvents).where(eq(monitoringEvents.treeId, target!.id)),
    ).toEqual([]);
    expect(await listStatusChanges(fresh, { type: "tree", id: target!.id })).toEqual([]);
    fresh.close();
  });

  it("removes a tree from its project only while it is still in it", async () => {
    const fresh = await createSeededTestDatabase();
    await removeTreeFromProject(fresh, "EGX-T-N3V8RA", "entoto-ridge-native-canopy");
    expect((await getTreeProfile(fresh, "EGX-T-N3V8RA"))?.projectId).toBeNull();
    await expect(
      removeTreeFromProject(fresh, "EGX-T-N3V8RA", "entoto-ridge-native-canopy"),
    ).rejects.toBeInstanceOf(RecordRuleError);
    fresh.close();
  });

  it("re-derives the status when the latest visit is deleted", async () => {
    const fresh = await createSeededTestDatabase();
    const target = await getTreeProfile(fresh, "EGX-T-W4NZ2A");
    await addMonitoringVisit(
      fresh,
      target!.publicId,
      {
        observedOn: TODAY,
        condition: "lost",
        note: "Recorded on the wrong tree.",
        recordedBy: "Field team",
      },
      TODAY,
    );
    const mistaken = (await getTreeProfile(fresh, target!.publicId))!.events.find(
      (e) => e.observedOn === TODAY,
    )!;
    expect((await getTreeProfile(fresh, target!.publicId))?.status).toBe("lost");
    const result = await deleteMonitoringVisit(fresh, target!.publicId, mistaken.id);
    expect(result).toMatchObject({ from: "lost", to: "healthy" });
    const after = await getTreeProfile(fresh, target!.publicId);
    expect(after?.status).toBe("healthy");
    expect(after?.events).toHaveLength(target!.events.length);
    fresh.close();
  });
});

describe("dashboard", () => {
  it("counts records rather than estimating them", async () => {
    const fresh = await createSeededTestDatabase();
    const summary = await loadDashboard(fresh, "2026-12-09");
    expect(summary.projects.total).toBe(SEED_PROJECTS.length);
    expect(summary.trees.total).toBe(SEED_TREES.length);
    expect(Object.values(summary.trees.byStatus).reduce((a, b) => a + b, 0)).toBe(
      SEED_TREES.length,
    );
    expect(summary.needsAttention.map((t) => t.publicId).sort()).toEqual(
      SEED_TREES.filter((t) => t.status === "needs_attention")
        .map((t) => t.publicId)
        .sort(),
    );
    expect(summary.recentChanges.length).toBeGreaterThan(0);
    expect(summary.recentVisits[0]?.kind).toBe("visit");
    fresh.close();
  });
});
