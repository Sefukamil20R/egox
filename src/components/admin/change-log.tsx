import { STATUS_CHANGE_SOURCE_INFO, describeEditedFields } from "@/domain/admin";
import type { RecordEdit, StatusChange } from "@/domain/records";
import { formatInstant, statusText } from "./status-label";

/** Status changes and detail edits of one project, newest first. */
export function ChangeLog({ changes, edits }: { changes: StatusChange[]; edits: RecordEdit[] }) {
  const items = [
    ...changes.map((c) => ({ at: c.changedAt, kind: "status" as const, change: c })),
    ...edits.map((e) => ({ at: e.changedAt, kind: "edit" as const, edit: e })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1));

  if (items.length === 0) {
    return <p className="text-sm text-ink-muted">No changes have been recorded yet.</p>;
  }
  return (
    <ol className="relative flex flex-col gap-4 border-l border-line pl-5">
      {items.map((item) => (
        <li key={`${item.kind}-${item.at}`} className="relative text-sm">
          <span
            aria-hidden="true"
            className="absolute top-1.5 -left-[1.4rem] size-2 rounded-full bg-line-strong ring-4 ring-white"
          />
          {item.kind === "status" ? (
            <>
              <p className="font-medium text-ink">
                {item.change.fromStatus
                  ? `${statusText(item.change.recordType, item.change.fromStatus)} → ${statusText(item.change.recordType, item.change.toStatus)}`
                  : `Recorded as ${statusText(item.change.recordType, item.change.toStatus)}`}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {STATUS_CHANGE_SOURCE_INFO[item.change.source].label} · {formatInstant(item.at)}
              </p>
              {item.change.note ? (
                <p className="mt-1 text-[0.8125rem] leading-relaxed text-ink-soft">
                  {item.change.note}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <p className="font-medium text-ink">
                Edited {describeEditedFields(item.edit.fields)}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Details edit · {formatInstant(item.at)}
              </p>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
