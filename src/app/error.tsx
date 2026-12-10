"use client";

import { RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/**
 * Route-level error boundary. Server error details are never shown to
 * visitors (Next.js replaces them with a digest in production); the digest
 * lets the error be matched to the server log.
 */
export default function ErrorPage({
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
    <section
      role="alert"
      className="page-container flex flex-1 flex-col justify-center py-20 md:py-28"
    >
      <p className="kicker text-status-lost">Something went wrong</p>
      <h1 className="mt-4 max-w-2xl font-display text-display-lg font-semibold text-ink">
        This page could not be loaded.
      </h1>
      <p className="mt-5 max-w-prose text-lede text-ink-soft">
        It may be a temporary problem. Try again, or return to the home page.
      </p>
      {error.digest && (
        <p className="mt-3 font-mono text-[0.8125rem] text-ink-muted">Reference: {error.digest}</p>
      )}
      <div className="mt-9 flex flex-wrap gap-3">
        <Button onClick={reset} size="lg">
          <RotateCcw aria-hidden="true" />
          Try again
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/">Go to home</Link>
        </Button>
      </div>
    </section>
  );
}
