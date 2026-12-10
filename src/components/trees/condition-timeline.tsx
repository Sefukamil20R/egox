import { TREE_STATUS_COLOR } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import type { MonitoringEvent } from "@/domain/records";
import { TREE_STATUS_INFO, TREE_STATUSES } from "@/domain/tree";
import { historyTimeline } from "@/domain/tree-history";
import { cn } from "@/lib/utils";

const pct = (value: number) => `${(value * 100).toFixed(3)}%`;

/**
 * The tree's condition from planting to today on one line: each visit is a
 * dot, and the line between visits takes the colour of the condition last
 * observed. The visit list below carries every detail in text, so this
 * picture is hidden from screen readers and summarised in its caption.
 */
export function ConditionTimeline({
  plantedOn,
  events,
  today,
  className,
}: {
  plantedOn: string;
  events: MonitoringEvent[];
  today: string;
  className?: string;
}) {
  const timeline = historyTimeline(plantedOn, events, today);
  const seen = TREE_STATUSES.filter((status) =>
    timeline.points.some((point) => point.condition === status),
  );

  return (
    <figure className={cn("rounded-card border border-line bg-white p-5 sm:p-7", className)}>
      <div aria-hidden="true" className="relative pt-2 pb-9">
        <div className="relative h-3 rounded-full bg-cloud">
          {timeline.spans.map((span, index) => (
            <span
              key={index}
              className="absolute inset-y-0 first:rounded-l-full last:rounded-r-full"
              style={{
                left: pct(span.from),
                width: pct(Math.max(span.to - span.from, 0.004)),
                backgroundColor: TREE_STATUS_COLOR[span.condition],
                opacity: 0.85,
              }}
            />
          ))}
          {timeline.points.map((point) => (
            <span
              key={point.id}
              title={`${formatCalendarDate(point.date)}: ${TREE_STATUS_INFO[point.condition].label}`}
              className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-soft"
              style={{ left: pct(point.at), backgroundColor: TREE_STATUS_COLOR[point.condition] }}
            />
          ))}
        </div>
        {timeline.years.map((mark) => (
          <span
            key={mark.year}
            className="absolute top-7 -translate-x-1/2 font-mono text-[0.6875rem] text-ink-muted"
            style={{ left: pct(mark.at) }}
          >
            <span className="mx-auto mb-1 block h-1.5 w-px bg-line-strong" />
            {mark.year}
          </span>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-4">
        <figcaption className="text-sm text-ink-soft">
          {timeline.points.length === 0
            ? `Planted ${formatCalendarDate(plantedOn)}. No visits recorded yet.`
            : `${timeline.points.length} ${timeline.points.length === 1 ? "visit" : "visits"} from ${formatCalendarDate(timeline.start)} to ${formatCalendarDate(timeline.points.at(-1)!.date)}.`}
        </figcaption>
        {seen.length > 0 && (
          <ul aria-label="Conditions shown" className="flex flex-wrap gap-x-4 gap-y-1.5">
            {seen.map((status) => (
              <li key={status} className="flex items-center gap-1.5 text-[0.8125rem] text-ink-soft">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: TREE_STATUS_COLOR[status] }}
                />
                {TREE_STATUS_INFO[status].label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </figure>
  );
}
