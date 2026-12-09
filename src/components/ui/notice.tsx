import { CircleAlert, Info, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type Tone = "info" | "caution" | "critical";

const tones: Record<Tone, { classes: string; icon: LucideIcon }> = {
  info: { classes: "border-lake-700/25 bg-lake-50 text-lake-700", icon: Info },
  caution: { classes: "border-ochre-800/25 bg-ochre-50 text-ochre-800", icon: TriangleAlert },
  critical: { classes: "border-clay-700/25 bg-clay-50 text-clay-700", icon: CircleAlert },
};

/** An inline callout for context, warnings and errors. Body text stays ink for readability. */
export function Notice({
  tone = "info",
  title,
  children,
  role,
  className,
}: {
  tone?: Tone;
  title: string;
  children?: ReactNode;
  role?: "status" | "alert";
  className?: string;
}) {
  const { classes, icon: Icon } = tones[tone];
  return (
    <div role={role} className={cx("flex gap-3 rounded-panel border p-4", classes, className)}>
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-1 text-[0.9375rem] text-ink-soft">{children}</div>}
      </div>
    </div>
  );
}
