import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Section opening: kicker, display title and an optional lede beside it. */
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
  kicker: string;
  title: ReactNode;
  lede?: ReactNode;
  tone?: "light" | "dark";
  className?: string;
  action?: ReactNode;
}) {
  const dark = tone === "dark";
  return (
    <div
      className={cn(
        "flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-16",
        className,
      )}
    >
      <div className="max-w-3xl">
        <p className={cn("kicker", dark ? "text-lime" : "text-lime-ink")}>{kicker}</p>
        <h2
          id={id}
          className={cn(
            "mt-3 font-display text-display-lg font-semibold",
            dark ? "text-white" : "text-ink",
          )}
        >
          {title}
        </h2>
      </div>
      {(lede || action) && (
        <div className="max-w-md lg:pb-2">
          {lede && <p className={cn("text-lede", dark ? "text-mint" : "text-ink-soft")}>{lede}</p>}
          {action && <div className={cn(lede && "mt-5")}>{action}</div>}
        </div>
      )}
    </div>
  );
}
