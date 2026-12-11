import { formatCalendarDate } from "@/domain/calendar-date";
import { PROJECT_STATUS_INFO, type ProjectStatus } from "@/domain/project";
import { TREE_STATUS_INFO, type TreeStatus } from "@/domain/tree";

/** The display label of a stored status, whichever record type it belongs to. */
export function statusText(recordType: "project" | "tree", status: string | null): string {
  if (!status) return "";
  return recordType === "project"
    ? (PROJECT_STATUS_INFO[status as ProjectStatus]?.label ?? status)
    : (TREE_STATUS_INFO[status as TreeStatus]?.label ?? status);
}

/** The calendar day (UTC) of a logged instant, formatted like every other date. */
export function formatInstant(iso: string): string {
  return formatCalendarDate(iso.slice(0, 10));
}
