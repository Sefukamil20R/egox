import type { Route } from "next";

export type NavItem = { href: Route; label: string; description: string };

/**
 * Primary navigation. Typed routes make a link to a missing page a compile
 * error. A section joins this list in the same change that builds it, so the
 * navigation never leads to an unfinished page.
 */
export const PRIMARY_NAV: NavItem[] = [
  {
    href: "/projects",
    label: "Projects",
    description: "Environmental initiatives across Ethiopia",
  },
  { href: "/about", label: "About", description: "Our mission and how records are kept" },
];

/** The project directory opened in its map view. */
export const MAP_VIEW_HREF = "/projects?view=map" as Route;
