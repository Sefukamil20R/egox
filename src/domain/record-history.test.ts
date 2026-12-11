import { describe, expect, it } from "vitest";
import type { MonitoringEvent, RecordEdit, StatusChange } from "./records";
import { treeRecordHistory } from "./record-history";

const visit = (
  id: string,
  observedOn: string,
  condition: MonitoringEvent["condition"],
): MonitoringEvent => ({
  id,
  treeId: "t",
  observedOn,
  condition,
  note: "Checked.",
  recordedBy: "Field team",
});

const change = (
  source: StatusChange["source"],
  changedAt: string,
  fromStatus: string | null,
  toStatus: string,
  note: string | null = null,
): StatusChange => ({
  id: `${source}-${changedAt}`,
  recordType: "tree",
  recordId: "t",
  fromStatus,
  toStatus,
  changedAt,
  note,
  source,
});

describe("treeRecordHistory", () => {
  it("keeps registration, visits, corrections and edits distinct, newest first", () => {
    const edits: RecordEdit[] = [
      {
        id: "e",
        recordType: "tree",
        recordId: "t",
        changedAt: "2026-03-02T09:00:00.000Z",
        fields: ["latitude", "longitude"],
      },
    ];
    const history = treeRecordHistory(
      [visit("a", "2025-06-01", "establishing"), visit("b", "2026-01-10", "healthy")],
      [
        change("created", "2025-05-01T08:00:00.000Z", null, "planted"),
        change("visit", "2026-01-10T10:00:00.000Z", "establishing", "healthy"),
        change(
          "correction",
          "2026-04-01T08:00:00.000Z",
          "healthy",
          "lost",
          "Cut down by the landowner.",
        ),
      ],
      edits,
    );
    expect(history.map((e) => e.kind)).toEqual([
      "correction",
      "edit",
      "visit",
      "visit",
      "registered",
    ]);
    expect(history[0]).toMatchObject({
      from: "healthy",
      to: "lost",
      note: "Cut down by the landowner.",
    });
    // The visit that changed the status is shown once, as a visit.
    expect(history.filter((e) => e.kind === "visit")).toHaveLength(2);
  });
});
