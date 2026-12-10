/**
 * A tree's monitoring history, read for display: how old it is, how its
 * condition moved between visits, and where each visit falls on a timeline
 * from planting to today. Pure functions over calendar dates (YYYY-MM-DD).
 */
import type { MonitoringEvent } from "./records";
import type { TreeCondition } from "./tree";

const DAY_MS = 86_400_000;

function toUtc(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

/** Whole calendar months from one date to another (never negative). */
export function monthsBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const months = (ty! - fy!) * 12 + (tm! - fm!) - (td! < fd! ? 1 : 0);
  return Math.max(0, months);
}

/** "2 years 3 months", "5 months", "Under a month". */
export function ageLabel(from: string, to: string): string {
  const months = monthsBetween(from, to);
  if (months === 0) return "Under a month";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (rest > 0) parts.push(`${rest} ${rest === 1 ? "month" : "months"}`);
  return parts.join(" ");
}

export type HistoryEntry = MonitoringEvent & {
  /** The condition at the visit before, when it was different. */
  changedFrom: TreeCondition | null;
};

/** Visits newest first, each marked with the condition it changed from, if any. */
export function historyEntries(events: MonitoringEvent[]): HistoryEntry[] {
  const ordered = [...events].sort((a, b) => a.observedOn.localeCompare(b.observedOn));
  return ordered
    .map((event, index) => {
      const previous = ordered[index - 1];
      return {
        ...event,
        changedFrom: previous && previous.condition !== event.condition ? previous.condition : null,
      };
    })
    .reverse();
}

export type TimelinePoint = { id: string; date: string; condition: TreeCondition; at: number };
export type TimelineSpan = { condition: TreeCondition; from: number; to: number };

/**
 * Positions (0 to 1) of each visit on a line from planting to `end`, and the
 * spans of condition between them: each condition holds until the next visit.
 * Year marks are 1 January of each year inside the range.
 */
export function historyTimeline(plantedOn: string, events: MonitoringEvent[], end: string) {
  const ordered = [...events].sort((a, b) => a.observedOn.localeCompare(b.observedOn));
  const last = ordered.at(-1)?.observedOn ?? plantedOn;
  const finish = end > last ? end : last;
  const total = Math.max(1, daysBetween(plantedOn, finish));
  const at = (date: string) => Math.min(1, Math.max(0, daysBetween(plantedOn, date) / total));

  const points: TimelinePoint[] = ordered.map((event) => ({
    id: event.id,
    date: event.observedOn,
    condition: event.condition,
    at: at(event.observedOn),
  }));
  const spans: TimelineSpan[] = points.map((point, index) => ({
    condition: point.condition,
    from: point.at,
    to: points[index + 1]?.at ?? 1,
  }));

  const years: { year: number; at: number }[] = [];
  const firstYear = Number(plantedOn.slice(0, 4)) + 1;
  const lastYear = Number(finish.slice(0, 4));
  for (let year = firstYear; year <= lastYear; year += 1) {
    years.push({ year, at: at(`${year}-01-01`) });
  }
  return { points, spans, years, start: plantedOn, end: finish };
}
