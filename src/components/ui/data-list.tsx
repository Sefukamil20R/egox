import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

/**
 * Key–value facts laid out like a specimen label: mono uppercase keys on a
 * hairline grid. Used for tree identity, project facts and admin summaries.
 */
export function DataList({
  items,
  columns = 2,
  className,
}: {
  items: { term: string; detail: ReactNode }[];
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  return (
    <dl
      className={cx(
        "grid gap-px overflow-hidden rounded-panel border border-rule bg-rule",
        columns >= 2 && "sm:grid-cols-2",
        columns === 3 && "lg:grid-cols-3",
        className,
      )}
    >
      {items.map(({ term, detail }) => (
        <div key={term} className="bg-paper-raised px-4 py-3.5">
          <dt className="eyebrow text-ink-muted">{term}</dt>
          <dd className="mt-1.5 text-[0.9375rem] text-ink">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}
