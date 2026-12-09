import Link from "next/link";
import { formatCoordinates, type LatLng } from "@/domain/geo";
import { cx } from "@/lib/cx";

/**
 * Provenance markers. Every place a record, location or person appears, one of
 * these states plainly what it is. They share one look (a dashed "specimen tag")
 * so visitors learn to recognise them.
 */

const tagClasses =
  "eyebrow inline-flex items-center gap-1.5 rounded-tag border border-dashed border-ink-muted/70 px-1.5 py-0.5 text-ink-muted";

/** Marks a project, tree or monitoring record as illustrative sample data. Links to the explanation. */
export function IllustrativeTag({
  className,
  label = "Illustrative record",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <Link
      href="/about#illustrative-data"
      className={cx(tagClasses, "transition-colors hover:border-ink hover:text-ink", className)}
    >
      <span aria-hidden="true" className="size-1.5 rotate-45 bg-ochre-400" />
      {label}
    </Link>
  );
}

/** Coordinates are always shown as approximate, in a fixed-width face like a survey tag. */
export function ApproxCoordinates({ value, className }: { value: LatLng; className?: string }) {
  return (
    <span className={cx("font-mono text-[0.8125rem] text-ink-soft", className)}>
      {formatCoordinates(value)}
      <span className="ml-1.5 text-ink-muted">(approx.)</span>
    </span>
  );
}

/** A fictional person or group name, labelled as such. */
export function FictionalName({ name }: { name: string }) {
  return (
    <span>
      {name}
      <span className="ml-1.5 text-[0.8125rem] text-ink-muted">(fictional)</span>
    </span>
  );
}
