/** Small, dependency-free geographic helpers. Coordinates are WGS84 degrees. */

export type LatLng = { latitude: number; longitude: number };
export type Bounds = { minLat: number; maxLat: number; minLng: number; maxLng: number };

export function isWithinBounds({ latitude, longitude }: LatLng, bounds: Bounds): boolean {
  return (
    latitude >= bounds.minLat &&
    latitude <= bounds.maxLat &&
    longitude >= bounds.minLng &&
    longitude <= bounds.maxLng
  );
}

/** Great-circle distance in kilometres (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Equirectangular projection scaled by cos(mid-latitude). Accurate enough for a
 * country-sized illustration near the equator (Ethiopia spans about 3–15°N) and
 * keeps the SVG outline and its points in exactly the same coordinate space.
 */
export function createProjection(bounds: Bounds, width: number, padding = 0) {
  const midLat = ((bounds.minLat + bounds.maxLat) / 2) * (Math.PI / 180);
  const xScale = Math.cos(midLat);
  const spanX = (bounds.maxLng - bounds.minLng) * xScale;
  const spanY = bounds.maxLat - bounds.minLat;
  const scale = (width - padding * 2) / spanX;
  const height = spanY * scale + padding * 2;

  return {
    width,
    height,
    project({ latitude, longitude }: LatLng): { x: number; y: number } {
      return {
        x: padding + (longitude - bounds.minLng) * xScale * scale,
        y: padding + (bounds.maxLat - latitude) * scale,
      };
    },
  };
}

/** Formats a coordinate pair for display, e.g. "6.60° N, 38.42° E". */
export function formatCoordinates({ latitude, longitude }: LatLng, digits = 2): string {
  const lat = `${Math.abs(latitude).toFixed(digits)}° ${latitude >= 0 ? "N" : "S"}`;
  const lng = `${Math.abs(longitude).toFixed(digits)}° ${longitude >= 0 ? "E" : "W"}`;
  return `${lat}, ${lng}`;
}
