import { ArrowUpRight, BookOpenText, FileText, FolderTree, Sprout, Tags } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { CitedPassage, SourceKind } from "@/domain/assistant";
import { cn } from "@/lib/utils";

const KIND: Record<
  SourceKind,
  { icon: typeof Sprout; label: string; one: string; plural: string }
> = {
  project: {
    icon: FolderTree,
    label: "Project record",
    one: "project record",
    plural: "project records",
  },
  tree: { icon: Sprout, label: "Tree record", one: "tree record", plural: "tree records" },
  guide: { icon: Tags, label: "E-GOX guide", one: "E-GOX guide", plural: "E-GOX guides" },
  note: { icon: FileText, label: "E-GOX note", one: "E-GOX note", plural: "E-GOX notes" },
  publication: {
    icon: BookOpenText,
    label: "Publication",
    one: "publication",
    plural: "publications",
  },
};

/** "1 tree record and 2 publications": what an answer rests on, by kind of source. */
export function summarizeSources(passages: CitedPassage[]): string {
  const counts = new Map<SourceKind, number>();
  for (const { source } of passages) counts.set(source.kind, (counts.get(source.kind) ?? 0) + 1);
  const parts = [...counts].map(
    ([kind, n]) => `${n} ${n === 1 ? KIND[kind].one : KIND[kind].plural}`,
  );
  return parts.length > 1
    ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`
    : (parts[0] ?? "");
}

export const sourceAnchor = (entry: string, n: number) => `${entry}-source-${n}`;

/** A source's title, linked to its record or original publication. Long URLs are never printed. */
export function SourceTitle({ source }: { source: CitedPassage["source"] }) {
  const className =
    "font-semibold text-ink underline decoration-line-strong decoration-1 underline-offset-4 transition-colors hover:text-canopy-600 hover:decoration-canopy-600";
  if (source.url) {
    return (
      <a href={source.url} target="_blank" rel="noopener noreferrer" className={className}>
        {source.title}
        <ArrowUpRight aria-hidden="true" className="ml-0.5 inline size-3.5 align-[-2px]" />
        <span className="sr-only"> (opens the original publication in a new tab)</span>
      </a>
    );
  }
  if (source.href) {
    return (
      // Hrefs are built on the server from record IDs and fixed pages.
      <Link href={source.href as Route} className={className}>
        {source.title}
      </Link>
    );
  }
  return <span className="font-semibold text-ink">{source.title}</span>;
}

/** Numbered sources for one answer; the numbers match the citation markers. */
export function SourceList({
  entry,
  passages,
  highlighted,
}: {
  entry: string;
  passages: CitedPassage[];
  highlighted: number | null;
}) {
  return (
    <ol className="space-y-2.5" aria-label="Sources">
      {passages.map(({ n, source }) => {
        const { icon: Icon, label } = KIND[source.kind];
        return (
          <li
            key={n}
            id={sourceAnchor(entry, n)}
            tabIndex={-1}
            className={cn(
              "group/source flex scroll-mt-32 scroll-mb-64 gap-3 rounded-2xl border bg-white p-3.5 transition-[border-color,box-shadow,translate] duration-300 ease-[var(--ease-out-soft)] outline-none",
              highlighted === n
                ? "border-canopy-600 shadow-[0_0_0_3px_var(--color-lime-soft)]"
                : "border-line hover:-translate-y-0.5 hover:border-line-strong hover:shadow-soft motion-reduce:hover:translate-y-0",
            )}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold transition-[background-color,color,scale] duration-300 group-hover/source:scale-110",
                highlighted === n ? "bg-lime text-canopy-950" : "bg-canopy-950 text-lime",
              )}
            >
              {n}
            </span>
            <div className="min-w-0 text-sm leading-snug">
              <p className="flex items-center gap-1.5 text-[0.8125rem] text-ink-muted">
                <Icon aria-hidden="true" className="size-3.5" />
                {label}
              </p>
              <p className="mt-1">
                <SourceTitle source={source} />
              </p>
              <p className="mt-0.5 text-[0.8125rem] text-ink-soft">
                {source.publisher}
                {source.section && <span className="text-ink-muted"> · {source.section}</span>}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
