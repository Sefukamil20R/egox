import { ClipboardCheck, PencilLine, ShieldAlert, Sprout } from "lucide-react";
import Link from "next/link";
import { TreeStatusBadge } from "@/components/ui/status-badge";
import { describeEditedFields } from "@/domain/admin";
import { formatCalendarDate } from "@/domain/calendar-date";
import type { TreeRecordEntry } from "@/domain/record-history";
import { TREE_STATUS_INFO } from "@/domain/tree";

const ICON = {
  visit: ClipboardCheck,
  registered: Sprout,
  correction: ShieldAlert,
  edit: PencilLine,
} as const;

const KIND_LABEL = {
  visit: "Monitoring visit",
  registered: "Registration",
  correction: "Status correction",
  edit: "Details edit",
} as const;

/** The tree's whole record, with each kind of entry labelled and visits editable. */
export function TreeHistory({
  entries,
  publicId,
}: {
  entries: TreeRecordEntry[];
  publicId: string;
}) {
  if (entries.length === 0) {
    return <p className="text-sm text-ink-muted">Nothing has been recorded yet.</p>;
  }
  return (
    <ol className="flex flex-col divide-y divide-line rounded-panel border border-line bg-white">
      {entries.map((entry, index) => {
        const Icon = ICON[entry.kind];
        return (
          <li
            key={`${entry.kind}-${index}`}
            className="grid grid-cols-[auto_1fr] gap-x-3.5 px-5 py-4"
          >
            <span
              aria-hidden="true"
              className="mt-0.5 flex size-7 items-center justify-center rounded-full bg-cloud text-canopy-600"
            >
              <Icon className="size-3.5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                <span className="font-semibold tracking-wide text-ink-soft uppercase">
                  {KIND_LABEL[entry.kind]}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={entry.date}>{formatCalendarDate(entry.date)}</time>
              </p>
              {entry.kind === "visit" ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <TreeStatusBadge status={entry.visit.condition} size="sm" />
                    {entry.visit.changedFrom ? (
                      <span className="text-xs text-ink-muted">
                        was {TREE_STATUS_INFO[entry.visit.changedFrom].label}
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-ink-soft">{entry.visit.note}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-xs text-ink-muted">
                    Recorded by {entry.visit.recordedBy}
                    <Link
                      href={`/admin/trees/${publicId}/visits/${entry.visit.id}`}
                      className="font-semibold text-canopy-600 underline-offset-4 hover:underline"
                    >
                      Edit visit
                    </Link>
                  </p>
                </>
              ) : entry.kind === "registered" ? (
                <p className="text-sm text-ink">
                  Registered as {TREE_STATUS_INFO[entry.status].label}
                </p>
              ) : entry.kind === "correction" ? (
                <>
                  <p className="text-sm text-ink">
                    {entry.from ? `${TREE_STATUS_INFO[entry.from].label} → ` : ""}
                    {TREE_STATUS_INFO[entry.to].label}
                  </p>
                  {entry.note ? (
                    <p className="text-sm leading-relaxed text-ink-soft">{entry.note}</p>
                  ) : null}
                </>
              ) : (
                <p className="text-sm text-ink">Edited {describeEditedFields(entry.fields)}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
