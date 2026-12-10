import { describe, expect, it } from "vitest";
import type { MonitoringEvent } from "./records";
import { ageLabel, historyEntries, historyTimeline, monthsBetween } from "./tree-history";

const visit = (id: string, observedOn: string, condition: MonitoringEvent["condition"]) => ({
  id,
  treeId: "t",
  observedOn,
  condition,
  note: id,
  recordedBy: "monitor",
});

describe("tree age", () => {
  it("counts whole calendar months", () => {
    expect(monthsBetween("2024-06-28", "2024-07-27")).toBe(0);
    expect(monthsBetween("2024-06-28", "2024-07-28")).toBe(1);
    expect(monthsBetween("2024-06-28", "2026-10-05")).toBe(27);
    expect(monthsBetween("2026-01-01", "2025-01-01")).toBe(0);
  });

  it("reads naturally", () => {
    expect(ageLabel("2024-06-28", "2024-07-01")).toBe("Under a month");
    expect(ageLabel("2024-06-28", "2025-06-28")).toBe("1 year");
    expect(ageLabel("2024-06-28", "2026-10-05")).toBe("2 years 3 months");
    expect(ageLabel("2024-06-28", "2024-08-30")).toBe("2 months");
  });
});

describe("history entries", () => {
  it("lists visits newest first and marks condition changes only", () => {
    const entries = historyEntries([
      visit("b", "2024-09-30", "establishing"),
      visit("a", "2024-06-28", "planted"),
      visit("c", "2025-01-22", "establishing"),
      visit("d", "2025-06-15", "healthy"),
    ]);
    expect(entries.map((entry) => entry.id)).toEqual(["d", "c", "b", "a"]);
    expect(entries.map((entry) => entry.changedFrom)).toEqual([
      "establishing",
      null,
      "planted",
      null,
    ]);
  });

  it("handles a tree with no visits", () => {
    expect(historyEntries([])).toEqual([]);
  });
});

describe("history timeline", () => {
  it("places visits between planting and today, with spans that meet", () => {
    const timeline = historyTimeline(
      "2024-01-01",
      [visit("a", "2024-01-01", "planted"), visit("b", "2025-01-01", "healthy")],
      "2026-01-01",
    );
    expect(timeline.points.map((point) => point.at)).toEqual([0, 366 / 731]);
    expect(timeline.spans).toEqual([
      { condition: "planted", from: 0, to: 366 / 731 },
      { condition: "healthy", from: 366 / 731, to: 1 },
    ]);
    expect(timeline.years.map((mark) => mark.year)).toEqual([2025, 2026]);
  });

  it("extends to the last visit when it is after the end date", () => {
    const timeline = historyTimeline(
      "2024-01-01",
      [visit("a", "2024-03-01", "planted")],
      "2024-02-01",
    );
    expect(timeline.end).toBe("2024-03-01");
    expect(timeline.points[0]?.at).toBe(1);
  });

  it("copes with no visits at all", () => {
    const timeline = historyTimeline("2024-01-01", [], "2024-01-01");
    expect(timeline.points).toEqual([]);
    expect(timeline.spans).toEqual([]);
  });
});
