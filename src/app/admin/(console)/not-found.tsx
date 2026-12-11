import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AdminNotFound() {
  return (
    <section className="admin-container flex flex-1 flex-col justify-center py-20">
      <p className="text-sm font-medium text-lime-ink">Not found</p>
      <h1 className="mt-3 font-display text-display-md font-semibold text-ink">
        This record could not be found.
      </h1>
      <p className="mt-4 max-w-prose text-[0.9375rem] leading-relaxed text-ink-soft">
        The link may be mistyped or out of date. Project addresses and tree IDs never change, so
        search the lists to find the record.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/admin/trees">Trees</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin/projects">Projects</Link>
        </Button>
      </div>
    </section>
  );
}
