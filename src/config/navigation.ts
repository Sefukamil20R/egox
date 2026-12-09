import type { Route } from "next";

export type NavItem = { href: Route; label: string; description: string };

/** Primary navigation. Typed routes make a link to a missing page a compile error. */
export const PRIMARY_NAV: NavItem[] = [
  { href: "/projects", label: "Projects", description: "Browse sample initiatives" },
  { href: "/map", label: "Map", description: "Explore projects across Ethiopia" },
  { href: "/trees", label: "Trees", description: "Follow individual tree records" },
  { href: "/assistant", label: "Assistant", description: "Ask a climate question" },
  { href: "/about", label: "About", description: "How this demo works" },
];
