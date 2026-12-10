import { BookOpen, Droplets, type LucideIcon, Sprout, Sun, Trees, Building2 } from "lucide-react";
import { PROJECT_CATEGORY_INFO, type ProjectCategory } from "@/domain/project";
import { cn } from "@/lib/utils";

export const CATEGORY_ICON: Record<ProjectCategory, LucideIcon> = {
  reforestation: Trees,
  agroforestry: Sprout,
  watershed_restoration: Droplets,
  urban_greening: Building2,
  clean_energy: Sun,
  climate_education: BookOpen,
};

/** Category as icon + label. Colour is reserved for status. */
export function CategoryLabel({
  category,
  className,
  withIcon = true,
}: {
  category: ProjectCategory;
  className?: string;
  withIcon?: boolean;
}) {
  const Icon = CATEGORY_ICON[category];
  return (
    <span className={cn("inline-flex items-center gap-1.5 kicker text-ink-muted", className)}>
      {withIcon && <Icon aria-hidden="true" className="size-3.5" strokeWidth={2} />}
      {PROJECT_CATEGORY_INFO[category].label}
    </span>
  );
}
