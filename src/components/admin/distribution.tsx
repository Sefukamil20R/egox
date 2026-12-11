import { StatusDot } from "@/components/ui/status-badge";
import { cn } from "@/lib/utils";

type Tone = Parameters<typeof StatusDot>[0]["tone"];

const BAR: Record<Tone, string> = {
  planned: "bg-status-planned-bright",
  active: "bg-status-active",
  done: "bg-status-done",
  paused: "bg-status-paused-bright",
  attention: "bg-status-attention",
  lost: "bg-status-lost",
};

/**
 * How records divide between statuses: a proportional bar (decorative) and the
 * same numbers as a list, which is what assistive technology reads.
 */
export function Distribution({
  items,
  label,
}: {
  label: string;
  items: { key: string; label: string; count: number; tone: Tone }[];
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  return (
    <div className="flex flex-col gap-3">
      <div aria-hidden="true" className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-cloud">
        {total > 0
          ? items
              .filter((item) => item.count > 0)
              .map((item) => (
                <span
                  key={item.key}
                  className={cn("h-full first:rounded-l-full last:rounded-r-full", BAR[item.tone])}
                  style={{ width: `${(item.count / total) * 100}%` }}
                />
              ))
          : null}
      </div>
      <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-1.5 text-[0.8125rem]">
        {items.map((item) => (
          <li
            key={item.key}
            className={cn("flex items-center gap-1.5", item.count === 0 && "text-ink-muted")}
          >
            <StatusDot tone={item.tone} />
            <span className="text-ink-soft">{item.label}</span>
            <span className="font-semibold text-ink tabular-nums">{item.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
