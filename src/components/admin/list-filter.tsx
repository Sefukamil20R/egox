import { Search } from "lucide-react";
import Link from "next/link";
import type { Route } from "next";
import { Button } from "@/components/ui/button";
import { FilterSelect } from "./filter-select";

/**
 * Search and status filter for a dashboard list. A plain GET form: it works
 * without JavaScript and the filtered list has a shareable address.
 */
export function ListFilter({
  action,
  query,
  status,
  statuses,
  label,
  placeholder,
}: {
  action: Route;
  query?: string;
  status?: string;
  statuses: readonly { value: string; label: string }[];
  label: string;
  placeholder: string;
}) {
  const active = Boolean(query || status);
  return (
    <form
      role="search"
      aria-label={label}
      action={action}
      className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
    >
      <div className="relative flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
        />
        <input
          type="search"
          name="q"
          defaultValue={query}
          maxLength={80}
          aria-label="Search"
          placeholder={placeholder}
          className="h-11 w-full rounded-full border border-line-strong bg-white pr-4 pl-10 text-[0.9375rem] text-ink placeholder:text-ink-muted hover:border-ink-muted focus-visible:border-canopy-600 focus-visible:ring-2 focus-visible:ring-canopy-600/25 focus-visible:outline-none"
        />
      </div>
      <div className="flex gap-2.5">
        <div className="flex-1 sm:w-52 sm:flex-none">
          <FilterSelect
            name="status"
            label="Status"
            allLabel="All statuses"
            defaultValue={status}
            options={statuses}
          />
        </div>
        <Button type="submit" variant="secondary">
          Apply
        </Button>
        {active ? (
          <Button asChild variant="ghost">
            <Link href={action}>Clear</Link>
          </Button>
        ) : null}
      </div>
    </form>
  );
}
