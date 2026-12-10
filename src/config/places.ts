import type { LatLng } from "@/domain/geo";

export type ReferencePlace = LatLng & { name: string };

/**
 * Towns used as reference labels on the close-up maps, so a marker is read
 * against places people know. Coordinates are town centres, rounded to two
 * decimals: enough to place a label, not a survey position.
 */
export const REFERENCE_TOWNS: readonly ReferencePlace[] = [
  { name: "Addis Ababa", latitude: 9.03, longitude: 38.74 },
  { name: "Adama", latitude: 8.54, longitude: 39.27 },
  { name: "Bahir Dar", latitude: 11.59, longitude: 37.39 },
  { name: "Gondar", latitude: 12.61, longitude: 37.47 },
  { name: "Debre Markos", latitude: 10.33, longitude: 37.72 },
  { name: "Mekelle", latitude: 13.5, longitude: 39.47 },
  { name: "Dessie", latitude: 11.13, longitude: 39.63 },
  { name: "Woldia", latitude: 11.83, longitude: 39.6 },
  { name: "Semera", latitude: 11.79, longitude: 41.01 },
  { name: "Dire Dawa", latitude: 9.6, longitude: 41.85 },
  { name: "Harar", latitude: 9.31, longitude: 42.12 },
  { name: "Jijiga", latitude: 9.35, longitude: 42.8 },
  { name: "Batu", latitude: 7.93, longitude: 38.72 },
  { name: "Shashemene", latitude: 7.2, longitude: 38.6 },
  { name: "Hawassa", latitude: 7.06, longitude: 38.48 },
  { name: "Aleta Wondo", latitude: 6.6, longitude: 38.42 },
  { name: "Dilla", latitude: 6.41, longitude: 38.31 },
  { name: "Hosaena", latitude: 7.55, longitude: 37.85 },
  { name: "Wolaita Sodo", latitude: 6.86, longitude: 37.76 },
  { name: "Arba Minch", latitude: 6.04, longitude: 37.55 },
  { name: "Karat-Konso", latitude: 5.25, longitude: 37.48 },
  { name: "Jimma", latitude: 7.67, longitude: 36.83 },
  { name: "Bonga", latitude: 7.27, longitude: 36.24 },
  { name: "Nekemte", latitude: 9.09, longitude: 36.55 },
  { name: "Gambela", latitude: 8.25, longitude: 34.59 },
  { name: "Asosa", latitude: 10.07, longitude: 34.53 },
  { name: "Mizan Teferi", latitude: 6.99, longitude: 35.58 },
];
