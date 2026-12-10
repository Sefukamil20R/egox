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
  {
    href: "/trees",
    label: "Trees",
    description: "Every tree, its QR tag and its monitoring history",
  },
  {
    href: "/assistant",
    label: "Assistant",
    description: "Questions answered from the records, with sources",
  },
  { href: "/about", label: "About", description: "Our mission and how records are kept" },
];

/** The interactive project map. Reached from the header's map button. */
export const MAP_VIEW_HREF = "/map" as Route;

/** Footer columns. Each destination appears once. */
export const FOOTER_GROUPS: { title: string; links: { href: Route; label: string }[] }[] = [
  {
    title: "Explore",
    links: [
      { href: "/projects", label: "Projects" },
      { href: MAP_VIEW_HREF, label: "Project map" },
      { href: "/trees", label: "Trees" },
      { href: "/assistant", label: "Climate assistant" },
    ],
  },
  {
    title: "E-GOX",
    links: [{ href: "/about", label: "About E-GOX" }],
  },
];
