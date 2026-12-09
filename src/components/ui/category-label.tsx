import { BookOpen, Droplets, type LucideIcon, Sprout, Sun, Trees, University } from "lucide-react";
import { PROJECT_CATEGORY_INFO, type ProjectCategory } from "@/domain/project";

/** Categories are typographic (icon + mono label), not coloured pills, to keep colour for status. */
export const CATEGORY_ICON: Record<ProjectCategory, LucideIcon> = {
  reforestation: Trees,
  agroforestry: Sprout,
  watershed_restoration: Droplets,
  urban_greening: University,
  clean_energy: Sun,
  climate_education: BookOpen,
};

export function CategoryLabel({ category }: { category: ProjectCategory }) {
  const Icon = CATEGORY_ICON[category];
  return (
    <span className="inline-flex items-center gap-1.5 eyebrow text-ink-soft">
      <Icon aria-hidden="true" className="size-3.5 text-moss-700" strokeWidth={2} />
      {PROJECT_CATEGORY_INFO[category].label}
    </span>
  );
}
