import type { ReactNode } from "react";
import { RevealWords } from "@/components/motion/reveal-words";
import { cn } from "@/lib/utils";

/**
 * Section opening: a labelled eyebrow, then the display title with an optional
 * lede beside it. Title and lede share a top line, so the lede never starts
 * above the title however long either runs.
 */
export function SectionHeading({
  id,
  kicker,
  title,
  lede,
  tone = "light",
  className,
  action,
}: {
  id: string;
  /** Optional label above the title; most sections read better without one. */
  kicker?: string;
  title: ReactNode;
  lede?: ReactNode;
  tone?: "light" | "dark";
  className?: string;
  action?: ReactNode;
}) {
  const dark = tone === "dark";
  return (
    <div className={className}>
      {kicker && <p className={cn("eyebrow", dark ? "text-lime" : "text-lime-ink")}>{kicker}</p>}
      <div
        className={cn(
          kicker && "mt-5",
          "grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-12",
        )}
      >
        <h2
          id={id}
          className={cn(
            "font-display text-display-lg font-semibold lg:col-span-7",
            dark ? "text-white" : "text-ink",
          )}
        >
          {typeof title === "string" ? <RevealWords text={title} /> : title}
        </h2>
        {(lede || action) && (
          <div className="max-w-xl lg:col-span-5 lg:pt-2.5">
            {lede && (
              <p className={cn("text-lede", dark ? "text-mint" : "text-ink-soft")}>{lede}</p>
            )}
            {action && <div className={cn(lede && "mt-5")}>{action}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
