/**
 * How the project directory is laid out. The view lives in the URL (?view=)
 * next to the filters, so a map view can be linked to and survives reloads.
 */
export const DIRECTORY_VIEWS = ["split", "list", "map"] as const;
export type DirectoryView = (typeof DIRECTORY_VIEWS)[number];

/** Default when no view is given: the list beside the map. */
export const DEFAULT_DIRECTORY_VIEW: DirectoryView = "split";

export function parseDirectoryView(raw: string | string[] | undefined): DirectoryView {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return (DIRECTORY_VIEWS as readonly string[]).includes(value ?? "")
    ? (value as DirectoryView)
    : DEFAULT_DIRECTORY_VIEW;
}

/** Appends the view to a filter query string ("" or "?…"), omitting the default. */
export function withDirectoryView(queryString: string, view: DirectoryView): string {
  if (view === DEFAULT_DIRECTORY_VIEW) return queryString;
  return queryString ? `${queryString}&view=${view}` : `?view=${view}`;
}

/**
 * Canonical address of a directory layout. The map layout is its own page
 * (/map); the list layouts live under /projects.
 */
export function directoryHref(queryString: string, view: DirectoryView): string {
  return view === "map" ? `/map${queryString}` : `/projects${withDirectoryView(queryString, view)}`;
}
