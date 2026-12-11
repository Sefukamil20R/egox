import { PROJECT_STATUS_INFO, type ProjectStatus } from "@/domain/project";
import { TREE_STATUS_INFO, type TreeStatus } from "@/domain/tree";
import { cn } from "@/lib/utils";

/**
 * Status is never conveyed by colour alone: every badge has a marker and a text
 * label, and each pairing is contrast-tested in tokens.test.ts.
 */
type Tone = "planned" | "active" | "done" | "paused" | "attention" | "lost";

const TONE_CLASSES: Record<Tone, { light: string; dark: string; dot: string; darkDot: string }> = {
  planned: {
    light: "bg-status-planned-soft text-status-planned",
    dark: "bg-white/[0.08] text-white",
    dot: "ring-2 ring-inset ring-status-planned bg-transparent",
    darkDot: "ring-2 ring-inset ring-status-planned-bright bg-transparent",
  },
  active: {
    light: "bg-status-active-soft text-status-active",
    dark: "bg-white/[0.08] text-white",
    dot: "bg-status-active",
    darkDot: "bg-status-active-bright",
  },
  done: {
    light: "bg-status-done-soft text-status-done",
    dark: "bg-white/[0.08] text-white",
    dot: "bg-status-done",
    darkDot: "bg-status-done-bright",
  },
  paused: {
    light: "bg-status-paused-soft text-status-paused",
    dark: "bg-white/[0.08] text-white",
    dot: "bg-status-paused",
    darkDot: "bg-status-paused-bright",
  },
  attention: {
    light: "bg-status-attention-soft text-status-attention",
    dark: "bg-white/[0.08] text-white",
    dot: "bg-status-attention",
    darkDot: "bg-status-attention-bright",
  },
  lost: {
    light: "bg-status-lost-soft text-status-lost",
    dark: "bg-white/[0.08] text-white",
    dot: "bg-status-lost",
    darkDot: "bg-status-lost-bright",
  },
};

export const PROJECT_STATUS_TONE: Record<ProjectStatus, Tone> = {
  planned: "planned",
  in_progress: "active",
  completed: "done",
  paused: "paused",
};

export const TREE_STATUS_TONE: Record<TreeStatus, Tone> = {
  planted: "planned",
  establishing: "done",
  healthy: "active",
  needs_attention: "attention",
  lost: "lost",
};

/** Map-marker colours by project status, as CSS custom properties. */
export const PROJECT_STATUS_COLOR: Record<ProjectStatus, { light: string; dark: string }> = {
  planned: { light: "var(--color-status-planned)", dark: "var(--color-status-planned-bright)" },
  in_progress: { light: "var(--color-status-active)", dark: "var(--color-status-active-bright)" },
  completed: { light: "var(--color-status-done)", dark: "var(--color-status-done-bright)" },
  paused: { light: "var(--color-status-paused)", dark: "var(--color-status-paused-bright)" },
};

/** Tree condition colours on dark surfaces (visit rings on the canopy). */
export const TREE_STATUS_COLOR_DARK: Record<TreeStatus, string> = {
  planted: "var(--color-status-planned-bright)",
  establishing: "var(--color-status-done-bright)",
  healthy: "var(--color-status-active-bright)",
  needs_attention: "var(--color-status-attention-bright)",
  lost: "var(--color-status-lost-bright)",
};

/** Tree condition colours, as CSS custom properties, for charts. */
export const TREE_STATUS_COLOR: Record<TreeStatus, string> = {
  planted: "var(--color-status-planned)",
  establishing: "var(--color-status-done)",
  healthy: "var(--color-status-active)",
  needs_attention: "var(--color-status-attention)",
  lost: "var(--color-status-lost)",
};

export function StatusDot({
  tone,
  surface = "light",
  className,
}: {
  tone: Tone;
  surface?: "light" | "dark";
  className?: string;
}) {
  const classes = TONE_CLASSES[tone];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        surface === "dark" ? classes.darkDot : classes.dot,
        className,
      )}
    />
  );
}

function Badge({
  tone,
  label,
  description,
  size = "md",
  surface = "light",
}: {
  tone: Tone;
  label: string;
  description: string;
  size?: "sm" | "md";
  surface?: "light" | "dark";
}) {
  return (
    <span
      title={description}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap",
        size === "md" ? "h-7 px-3 text-[0.8125rem]" : "h-6 px-2.5 text-xs",
        surface === "dark" ? TONE_CLASSES[tone].dark : TONE_CLASSES[tone].light,
      )}
    >
      <StatusDot tone={tone} surface={surface} />
      {label}
    </span>
  );
}

export function ProjectStatusBadge({
  status,
  size,
  surface,
}: {
  status: ProjectStatus;
  size?: "sm" | "md";
  surface?: "light" | "dark";
}) {
  return (
    <Badge
      tone={PROJECT_STATUS_TONE[status]}
      {...PROJECT_STATUS_INFO[status]}
      size={size}
      surface={surface}
    />
  );
}

export function TreeStatusBadge({
  status,
  size,
  surface,
}: {
  status: TreeStatus;
  size?: "sm" | "md";
  surface?: "light" | "dark";
}) {
  return (
    <Badge
      tone={TREE_STATUS_TONE[status]}
      {...TREE_STATUS_INFO[status]}
      size={size}
      surface={surface}
    />
  );
}
