/**
 * Calendar dates (planting day, observation day) are stored as `YYYY-MM-DD`
 * strings, not timestamps: they have no time of day or timezone, and a
 * timestamp would shift them across midnight in some timezones.
 */

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isCalendarDate(value: string): boolean {
  const match = CALENDAR_DATE.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** Today's calendar date in UTC. Injectable `now` keeps callers testable. */
export function todayCalendarDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** e.g. "12 Jul 2024". Formatted in UTC so server and client always agree. */
/** "12 Jun 2024", or "Jun 2024" with precision "month". */
export function formatCalendarDate(value: string, precision: "day" | "month" = "day"): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: precision === "day" ? "numeric" : undefined,
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}
