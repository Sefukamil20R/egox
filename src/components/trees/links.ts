import type { Route } from "next";

/** Canonical route of a tree's public profile: the address its QR tag opens. */
export function treeHref(publicId: string): Route {
  return `/trees/${publicId}` as Route;
}
