import Link from "next/link";
import { treeHref } from "@/components/trees/links";
import { TreeStatusBadge } from "@/components/ui/status-badge";
import { formatCalendarDate } from "@/domain/calendar-date";
import type { ProjectTree } from "@/domain/records";
import { cn } from "@/lib/utils";

function visitsLabel(tree: ProjectTree) {
  if (!tree.lastObservedOn) return "No visits yet";
  return `${formatCalendarDate(tree.lastObservedOn)} · ${tree.visitCount} ${tree.visitCount === 1 ? "visit" : "visits"}`;
}

/**
 * A project's trees. A real table from the sm breakpoint (columns are
 * meaningful to compare); stacked entries on narrow phones, where five
 * columns cannot fit without horizontal scrolling.
 */
export function TreeRegister({ trees, className }: { trees: ProjectTree[]; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-card border border-line bg-white", className)}>
      <table className="hidden w-full text-left text-[0.9375rem] sm:table">
        <thead className="border-b border-line bg-cloud">
          <tr>
            {["Tree ID", "Species", "Planted", "Last visit", "Status"].map((heading) => (
              <th key={heading} scope="col" className="px-5 py-3 kicker font-medium text-ink-muted">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {trees.map((tree) => (
            <tr key={tree.id} className="align-top">
              <th
                scope="row"
                className="px-5 py-4 font-mono text-[0.8125rem] font-normal whitespace-nowrap text-ink"
              >
                <Link
                  href={treeHref(tree.publicId)}
                  className="text-canopy-600 underline decoration-line-strong underline-offset-4 transition-colors hover:text-canopy-900 hover:decoration-canopy-600"
                >
                  {tree.publicId}
                </Link>
              </th>
              <td className="px-5 py-4">
                <em className="text-ink">{tree.species}</em>
                {tree.commonName && (
                  <span className="block text-[0.8125rem] text-ink-muted">{tree.commonName}</span>
                )}
              </td>
              <td className="px-5 py-4 whitespace-nowrap text-ink-soft">
                {formatCalendarDate(tree.plantedOn)}
              </td>
              <td className="px-5 py-4 whitespace-nowrap text-ink-soft">
                {tree.lastObservedOn ? formatCalendarDate(tree.lastObservedOn) : "None"}
                <span className="block text-[0.8125rem] text-ink-muted">
                  {tree.visitCount} {tree.visitCount === 1 ? "visit" : "visits"}
                </span>
              </td>
              <td className="px-5 py-4">
                <TreeStatusBadge status={tree.status} size="sm" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line sm:hidden">
        {trees.map((tree) => (
          <li key={tree.id} className="px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <Link
                href={treeHref(tree.publicId)}
                className="font-mono text-[0.8125rem] text-canopy-600 underline decoration-line-strong underline-offset-4"
              >
                {tree.publicId}
              </Link>
              <TreeStatusBadge status={tree.status} size="sm" />
            </div>
            <p className="mt-2">
              <em className="text-ink">{tree.species}</em>
              {tree.commonName && <span className="text-ink-muted"> · {tree.commonName}</span>}
            </p>
            <dl className="mt-2 grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 text-[0.8125rem]">
              <dt className="text-ink-muted">Planted</dt>
              <dd className="text-ink-soft">{formatCalendarDate(tree.plantedOn)}</dd>
              <dt className="text-ink-muted">Last visit</dt>
              <dd className="text-ink-soft">{visitsLabel(tree)}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
