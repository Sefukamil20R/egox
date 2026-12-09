/** Tree vocabulary: controlled values and their user-facing meaning. */

export const TREE_STATUSES = [
  "planted",
  "establishing",
  "healthy",
  "needs_attention",
  "lost",
] as const;
export type TreeStatus = (typeof TREE_STATUSES)[number];

/** A monitoring observation records the condition seen on a date, using the same scale. */
export type TreeCondition = TreeStatus;

export const TREE_STATUS_INFO: Record<TreeStatus, { label: string; description: string }> = {
  planted: {
    label: "Planted",
    description: "Recently planted; no follow-up observation yet.",
  },
  establishing: {
    label: "Establishing",
    description: "Rooting and adapting to the site; still vulnerable.",
  },
  healthy: {
    label: "Healthy",
    description: "Growing well at the last observation.",
  },
  needs_attention: {
    label: "Needs attention",
    description: "A problem was observed and follow-up care is planned.",
  },
  lost: {
    label: "Lost",
    description: "The tree did not survive. The record is kept for transparency.",
  },
};
