import Link from "next/link";

/**
 * Persistent provenance notice above the header. Deliberately not dismissible:
 * the fact that every record is illustrative applies to every page. It is a
 * landmark (aside) so screen-reader users navigating by region still reach it.
 */
export function DemoStrip() {
  return (
    <aside aria-label="Prototype notice" className="bg-ink text-paper">
      <p className="page-container flex min-h-9 items-center justify-between gap-4 py-1.5 text-[0.8125rem] leading-snug">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-1.5 shrink-0 rotate-45 bg-ochre-400" />
          <span>
            <span className="font-semibold">Prototype.</span>{" "}
            <span className="text-mist">
              <span className="sm:hidden">All records are illustrative.</span>
              <span className="hidden sm:inline">
                Every project, tree, contributor and observation shown is illustrative sample data,
                not verified.
              </span>
            </span>
          </span>
        </span>
        <Link
          href="/about"
          className="shrink-0 font-medium text-paper underline decoration-mist/60 underline-offset-4 transition-colors hover:decoration-paper"
        >
          About this demo
        </Link>
      </p>
    </aside>
  );
}
