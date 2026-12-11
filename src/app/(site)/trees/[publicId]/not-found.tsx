import { Search, TreePine } from "lucide-react";
import Link from "next/link";

/** Shown for a tree ID that is malformed or not in the register. */
export default function TreeNotFound() {
  return (
    <section className="page-container flex flex-1 flex-col items-center py-20 text-center md:py-28">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-cloud text-canopy-600">
        <TreePine aria-hidden="true" className="size-6" />
      </span>
      <p className="mt-6 eyebrow text-lime-ink">Tree not found</p>
      <h1 className="mt-5 max-w-2xl font-display text-display-lg font-semibold text-ink">
        No tree has this ID.
      </h1>
      <p className="mt-5 max-w-lg text-lede text-ink-soft">
        Tree IDs look like EGX-T-W4NZ2A. Check the letters on the tag, or search for the tree by its
        ID, species or place.
      </p>
      <form
        action="/trees"
        method="get"
        role="search"
        aria-label="Find a tree"
        className="mt-9 flex w-full max-w-md gap-2"
      >
        <label htmlFor="tree-lookup" className="sr-only">
          Tree ID, species or place
        </label>
        <div className="relative flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-muted"
          />
          <input
            id="tree-lookup"
            name="q"
            type="search"
            maxLength={80}
            placeholder="EGX-T-…"
            className="h-12 w-full rounded-full border border-line-strong bg-white pr-4 pl-11 text-[0.9375rem] text-ink focus-visible:border-canopy-600 focus-visible:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-12 rounded-full bg-canopy-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-canopy-700"
        >
          Search
        </button>
      </form>
      <Link
        href="/trees"
        className="mt-6 text-sm font-semibold text-canopy-600 hover:text-canopy-900"
      >
        Browse all trees
      </Link>
    </section>
  );
}
