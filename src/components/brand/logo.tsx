import { cn } from "@/lib/utils";

/**
 * The E-GOX mark: a leaf growing from a point on the land, set in a rounded
 * tile. `tone` picks the tile for light or dark surfaces.
 */
export function LogoMark({
  className,
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const tile = tone === "dark" ? "var(--color-lime)" : "var(--color-canopy-900)";
  const leaf = tone === "dark" ? "var(--color-canopy-950)" : "var(--color-lime)";
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("shrink-0", className)}>
      <rect width="32" height="32" rx="9" fill={tile} />
      <path
        d="M9.5 22.5c0-7.6 5.6-12.6 14.4-12.8-.6 8.6-5.6 13.6-12.6 13.6"
        fill="none"
        stroke={leaf}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path d="M9.5 23.3 16.6 16" stroke={leaf} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark tone={tone} className="size-8" />
      <span
        className={cn(
          "text-lg font-bold tracking-[-0.03em]",
          tone === "dark" ? "text-white" : "text-ink",
        )}
      >
        E-GOX
      </span>
    </span>
  );
}
