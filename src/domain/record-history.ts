/**
 * A tree's full record history for display: monitoring visits, its
 * registration, manual status corrections and edits to its details, each kept
 * distinct. Status changes made by visits are not listed separately, because
 * the visit itself shows the observed condition.
 */
import { historyEntries, type HistoryEntry } from "./tree-history";
import type { MonitoringEvent, RecordEdit, StatusChange } from "./records";
import type { TreeStatus } from "./tree";

export type TreeRecordEntry =
  | { kind: "visit"; date: string; visit: HistoryEntry }
  | { kind: "registered"; date: string; at: string; status: TreeStatus }
  | {
      kind: "correction";
      date: string;
      at: string;
      from: TreeStatus | null;
      to: TreeStatus;
      note: string | null;
    }
  | { kind: "edit"; date: string; at: string; fields: string[] };

/** The calendar day (UTC) of an ISO instant. */
const dayOf = (iso: string) => iso.slice(0, 10);

/** Newest first. Entries on the same day keep the order they were recorded, newest first. */
export function treeRecordHistory(
  events: MonitoringEvent[],
  changes: StatusChange[],
  edits: RecordEdit[],
): TreeRecordEntry[] {
  const entries: TreeRecordEntry[] = [
    ...historyEntries(events).map((visit) => ({
      kind: "visit" as const,
      date: visit.observedOn,
      visit,
    })),
    ...changes.flatMap((change): TreeRecordEntry[] => {
      if (change.source === "created") {
        return [
          {
            kind: "registered",
            date: dayOf(change.changedAt),
            at: change.changedAt,
            status: change.toStatus as TreeStatus,
          },
        ];
      }
      if (change.source === "correction") {
        return [
          {
            kind: "correction",
            date: dayOf(change.changedAt),
            at: change.changedAt,
            from: change.fromStatus as TreeStatus | null,
            to: change.toStatus as TreeStatus,
            note: change.note,
          },
        ];
      }
      return [];
    }),
    ...edits.map((edit) => ({
      kind: "edit" as const,
      date: dayOf(edit.changedAt),
      at: edit.changedAt,
      fields: edit.fields,
    })),
  ];
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      if (a.entry.date !== b.entry.date) return a.entry.date < b.entry.date ? 1 : -1;
      const atA = "at" in a.entry ? a.entry.at : "";
      const atB = "at" in b.entry ? b.entry.at : "";
      if (atA !== atB) return atA < atB ? 1 : -1;
      return a.index - b.index;
    })
    .map(({ entry }) => entry);
}
