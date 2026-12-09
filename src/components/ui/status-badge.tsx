import {
  CalendarClock,
  CircleCheck,
  CirclePause,
  CircleX,
  Leaf,
  type LucideIcon,
  Shovel,
  Sprout,
  TriangleAlert,
  Waypoints,
} from "lucide-react";
import { PROJECT_STATUS_INFO, type ProjectStatus } from "@/domain/project";
import { TREE_STATUS_INFO, type TreeStatus } from "@/domain/tree";
import { cx } from "@/lib/cx";

/**
 * Status is never conveyed by colour alone: every badge has an icon and a text
 * label, and each tone pairing is contrast-tested in tokens.test.ts.
 */
type Tone = "slate" | "moss" | "lake" | "ochre" | "clay";

const toneClasses: Record<Tone, string> = {
  slate: "bg-slate-50 text-slate-700",
  moss: "bg-moss-50 text-moss-800",
  lake: "bg-lake-50 text-lake-700",
  ochre: "bg-ochre-50 text-ochre-800",
  clay: "bg-clay-50 text-clay-700",
};

export const PROJECT_STATUS_STYLE: Record<ProjectStatus, { tone: Tone; icon: LucideIcon }> = {
  planned: { tone: "slate", icon: CalendarClock },
  in_progress: { tone: "moss", icon: Waypoints },
  completed: { tone: "lake", icon: CircleCheck },
  paused: { tone: "ochre", icon: CirclePause },
};

export const TREE_STATUS_STYLE: Record<TreeStatus, { tone: Tone; icon: LucideIcon }> = {
  planted: { tone: "slate", icon: Shovel },
  establishing: { tone: "lake", icon: Sprout },
  healthy: { tone: "moss", icon: Leaf },
  needs_attention: { tone: "ochre", icon: TriangleAlert },
  lost: { tone: "clay", icon: CircleX },
};

function Badge({
  tone,
  icon: Icon,
  label,
  description,
  size = "md",
}: {
  tone: Tone;
  icon: LucideIcon;
  label: string;
  description: string;
  size?: "sm" | "md";
}) {
  return (
    <span
      title={description}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap",
        size === "md" ? "px-2.5 py-1 text-[0.8125rem]" : "px-2 py-0.5 text-xs",
        toneClasses[tone],
      )}
    >
      <Icon
        aria-hidden="true"
        className={size === "md" ? "size-3.5" : "size-3"}
        strokeWidth={2.25}
      />
      {label}
    </span>
  );
}

export function ProjectStatusBadge({
  status,
  size,
}: {
  status: ProjectStatus;
  size?: "sm" | "md";
}) {
  return <Badge {...PROJECT_STATUS_STYLE[status]} {...PROJECT_STATUS_INFO[status]} size={size} />;
}

export function TreeStatusBadge({ status, size }: { status: TreeStatus; size?: "sm" | "md" }) {
  return <Badge {...TREE_STATUS_STYLE[status]} {...TREE_STATUS_INFO[status]} size={size} />;
}
