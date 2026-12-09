/** Project vocabulary: controlled values and their user-facing meaning. */

export const PROJECT_CATEGORIES = [
  "reforestation",
  "agroforestry",
  "watershed_restoration",
  "urban_greening",
  "clean_energy",
  "climate_education",
] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const PROJECT_STATUSES = ["planned", "in_progress", "completed", "paused"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_CATEGORY_INFO: Record<
  ProjectCategory,
  { label: string; description: string }
> = {
  reforestation: {
    label: "Reforestation",
    description: "Re-establishing tree cover on land where forest has been lost or degraded.",
  },
  agroforestry: {
    label: "Agroforestry",
    description: "Growing trees together with crops or livestock on the same land.",
  },
  watershed_restoration: {
    label: "Watershed restoration",
    description: "Protecting soils, slopes and shorelines that feed rivers and lakes.",
  },
  urban_greening: {
    label: "Urban greening",
    description: "Planting and caring for trees in towns, schools and public spaces.",
  },
  clean_energy: {
    label: "Clean energy",
    description: "Renewable energy that supports environmental work on the ground.",
  },
  climate_education: {
    label: "Climate education",
    description: "Learning programmes about climate, ecosystems and local action.",
  },
};

export const PROJECT_STATUS_INFO: Record<ProjectStatus, { label: string; description: string }> = {
  planned: {
    label: "Planned",
    description: "Scoped and scheduled; field work has not started.",
  },
  in_progress: {
    label: "In progress",
    description: "Field work is under way.",
  },
  completed: {
    label: "Completed",
    description: "The planned work has finished.",
  },
  paused: {
    label: "Paused",
    description: "Work is temporarily on hold; the record explains why.",
  },
};
