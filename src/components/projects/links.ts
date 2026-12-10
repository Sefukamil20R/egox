import type { Route } from "next";

/** Canonical route of a project record. */
export function projectHref(slug: string): Route {
  return `/projects/${slug}` as Route;
}
