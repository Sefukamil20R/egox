import { InView } from "@/components/motion/in-view";
import { StatusDot, TREE_STATUS_TONE, TreeStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import type { TreeProfile } from "@/domain/records";

const LATEST_VISITS = 4;

/**
 * A tree's public profile as it appears on a phone after scanning its tag:
 * identity on a canopy header, then its latest monitoring visits, newest first.
 */
export function TreeRecordExcerpt({ tree }: { tree: TreeProfile }) {
  const latest = [...tree.events].reverse().slice(0, LATEST_VISITS);
  const earlier = tree.events.length - latest.length;

  return (
    <div className="mx-auto w-full max-w-[22rem] rounded-[2.75rem] bg-[#0b1714] p-3 shadow-[0_40px_80px_-30px_rgb(3_32_26/0.55)]">
      <article
        aria-labelledby="record-excerpt-title"
        className="overflow-hidden rounded-[2.1rem] bg-white"
      >
        <header className="on-dark bg-canopy-900 px-6 pt-7 pb-6 text-white">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[0.8125rem] text-mint">{tree.publicId}</p>
            <TreeStatusBadge status={tree.status} size="sm" surface="dark" />
          </div>
          <h3
            id="record-excerpt-title"
            className="mt-5 font-display text-[2rem] leading-none font-medium tracking-tight italic"
          >
            {tree.species}
          </h3>
          <p className="mt-2 text-sm text-mint">
            {tree.commonName ? `${tree.commonName} · ` : ""}planted{" "}
            {formatCalendarDate(tree.plantedOn)}
          </p>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-[0.8125rem]">
            <div>
              <dt className="text-mint-muted">Project</dt>
              <dd className="mt-0.5 leading-snug">
                {tree.project?.name ?? "Not part of a project"}
              </dd>
            </div>
            <div>
              <dt className="text-mint-muted">Planted by</dt>
              <dd className="mt-0.5 leading-snug">{tree.contributorName}</dd>
            </div>
          </dl>
        </header>

        <div className="px-6 pt-5 pb-7">
          <h4 className="kicker text-ink-muted">Monitoring</h4>
          <InView as="ol" className="reveal-stagger mt-4">
            {latest.map((event, index) => (
              <li
                key={event.id}
                className="relative grid grid-cols-[0.875rem_1fr] gap-x-3.5 pb-5 last:pb-0"
              >
                <span aria-hidden="true" className="relative flex justify-center">
                  <StatusDot
                    tone={TREE_STATUS_TONE[event.condition]}
                    className={index === 0 ? "mt-1.5 size-2.5" : "mt-1.5 size-2.5 opacity-50"}
                  />
                  {index < latest.length - 1 && (
                    <span className="absolute top-5 -bottom-1 w-px bg-line" />
                  )}
                </span>
                <div>
                  <time dateTime={event.observedOn} className="font-mono text-xs text-ink-muted">
                    {formatCalendarDate(event.observedOn)}
                  </time>
                  <p className="mt-0.5 text-sm leading-snug text-ink">{event.note}</p>
                </div>
              </li>
            ))}
          </InView>
          {earlier > 0 && (
            <p className="mt-5 border-t border-line pt-4 text-xs text-ink-muted">
              {earlier} earlier {earlier === 1 ? "visit" : "visits"} since planting
            </p>
          )}
        </div>
      </article>
    </div>
  );
}
