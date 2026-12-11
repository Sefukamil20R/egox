import { ArrowRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A text link with a trailing arrow that nudges forward on hover. */
export function ArrowLink({
  href,
  children,
  tone = "light",
  className,
}: {
  href: Route;
  children: ReactNode;
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2 rounded-sm text-[0.9375rem] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-canopy-600 focus-visible:ring-offset-4",
        tone === "dark" ? "text-lime hover:text-white" : "text-canopy-600 hover:text-canopy-900",
        className,
      )}
    >
      <span className="underline-grow">{children}</span>
      <ArrowRight
        aria-hidden="true"
        className="size-4 transition-transform duration-300 ease-[var(--ease-out-soft)] group-hover:translate-x-1"
      />
    </Link>
  );
}
