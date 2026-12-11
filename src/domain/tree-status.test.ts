import { describe, expect, it } from "vitest";
import {
  deriveTreeStatus,
  plantingDateProblem,
  type StatusVisit,
  visitDateProblem,
  visitOutcome,
} from "./tree-status";

const visit = (
  id: string,
  observedOn: string,
  condition: StatusVisit["condition"],
): StatusVisit => ({
  id,
  observedOn,
  condition,
});

describe("deriveTreeStatus", () => {
  it("keeps the recorded status when there is no dated information", () => {
    expect(deriveTreeStatus("planted", [], [])).toEqual({
      kind: "record",
      date: null,
      status: "planted",
    });
  });

  it("follows the latest visit, whatever order visits were entered in", () => {
    const visits = [visit("b", "2026-05-01", "healthy"), visit("a", "2025-10-01", "establishing")];
    expect(deriveTreeStatus("planted", visits, [])).toMatchObject({
      kind: "visit",
      status: "healthy",
    });
  });

  it("lets a correction override older visits, and a later visit override the correction", () => {
    const visits = [visit("a", "2026-05-01", "healthy")];
    const corrections = [{ changedOn: "2026-06-10", toStatus: "lost" as const }];
    expect(deriveTreeStatus("healthy", visits, corrections)).toMatchObject({
      kind: "correction",
      status: "lost",
    });
    expect(
      deriveTreeStatus(
        "lost",
        [...visits, visit("b", "2026-06-10", "needs_attention")],
        corrections,
      ),
    ).toMatchObject({ kind: "visit", status: "needs_attention" });
  });
});

describe("same-day information", () => {
  it("lets whichever was recorded later win", () => {
    const morningVisit = {
      ...visit("a", "2026-12-10", "healthy"),
      recordedAt: "2026-12-10T07:00:00.000Z",
    };
    const correction = {
      changedOn: "2026-12-10",
      toStatus: "lost" as const,
      recordedAt: "2026-12-10T09:00:00.000Z",
    };
    expect(deriveTreeStatus("healthy", [morningVisit], [correction])).toMatchObject({
      kind: "correction",
      status: "lost",
    });
    const eveningVisit = {
      ...visit("b", "2026-12-10", "establishing"),
      recordedAt: "2026-12-10T16:00:00.000Z",
    };
    expect(deriveTreeStatus("lost", [morningVisit, eveningVisit], [correction])).toMatchObject({
      kind: "visit",
      status: "establishing",
    });
  });
});

describe("visitOutcome", () => {
  const state = {
    recorded: "healthy" as const,
    visits: [visit("a", "2026-05-01", "healthy")],
    corrections: [],
  };

  it("applies a visit dated on or after the latest information", () => {
    expect(visitOutcome(visit("n", "2026-05-01", "needs_attention"), state)).toEqual({
      applied: true,
      from: "healthy",
      to: "needs_attention",
    });
  });

  it("never lets a backdated visit overwrite a newer visit", () => {
    expect(visitOutcome(visit("n", "2026-01-01", "lost"), state)).toEqual({
      applied: false,
      status: "healthy",
      newerBasis: "visit",
      newerDate: "2026-05-01",
    });
  });

  it("never lets a backdated visit overwrite a newer correction", () => {
    const corrected = {
      ...state,
      recorded: "lost" as const,
      corrections: [{ changedOn: "2026-07-01", toStatus: "lost" as const }],
    };
    expect(visitOutcome(visit("n", "2026-06-01", "healthy"), corrected)).toEqual({
      applied: false,
      status: "lost",
      newerBasis: "correction",
      newerDate: "2026-07-01",
    });
  });

  it("treats an edited visit as replacing its earlier version", () => {
    // Moving the only visit later keeps it the latest; its new condition applies.
    expect(visitOutcome(visit("a", "2026-06-01", "establishing"), state)).toMatchObject({
      applied: true,
      to: "establishing",
    });
  });
});

describe("date rules", () => {
  it("keeps visits between planting and today", () => {
    expect(visitDateProblem("2024-06-01", "2024-06-01", "2026-12-10")).toBeNull();
    expect(visitDateProblem("2024-05-31", "2024-06-01", "2026-12-10")).toMatch(
      /before the tree was planted/,
    );
    expect(visitDateProblem("2026-12-11", "2024-06-01", "2026-12-10")).toMatch(/future/);
  });

  it("keeps the planting date before the first visit and not in the future", () => {
    expect(plantingDateProblem("2024-06-01", "2024-09-01", "2026-12-10")).toBeNull();
    expect(plantingDateProblem("2024-10-01", "2024-09-01", "2026-12-10")).toMatch(
      /first recorded visit/,
    );
    expect(plantingDateProblem("2027-01-01", null, "2026-12-10")).toMatch(/future/);
  });
});
