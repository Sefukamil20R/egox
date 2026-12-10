/**
 * Editorial choices for the home page: which records it features. Kept as
 * configuration so the page reads from the same records as everything else.
 * If a referenced record no longer exists, the page falls back gracefully.
 */
export const HOME_FEATURES = {
  /** Shown large, as the lead initiative. */
  leadProjectSlug: "entoto-ridge-native-canopy",
  /** Supporting initiatives, chosen to show every project status. */
  supportingProjectSlugs: [
    "dire-dawa-schoolyard-greening",
    "rift-valley-faidherbia-parkland",
    "lake-tana-shoreline-buffer",
  ],
  /** The tree whose record is excerpted on the home page. */
  recordTreePublicId: "EGX-T-W4NZ2A",
} as const;
