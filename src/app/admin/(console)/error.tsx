"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Unexpected failures inside the dashboard. Details stay in the server log; the digest links them. */
export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <section role="alert" className="admin-container flex flex-1 flex-col justify-center py-20">
      <p className="text-sm font-medium text-status-lost">Something went wrong</p>
      <h1 className="mt-3 font-display text-display-md font-semibold text-ink">
        This page could not be loaded.
      </h1>
      <p className="mt-4 max-w-prose text-[0.9375rem] leading-relaxed text-ink-soft">
        Nothing was saved by the step that failed. Try again, or go back to the overview.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-[0.8125rem] text-ink-muted">Reference: {error.digest}</p>
      ) : null}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={reset}>
          <RotateCcw aria-hidden="true" />
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/admin">Overview</Link>
        </Button>
      </div>
    </section>
  );
}
