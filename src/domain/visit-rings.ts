/**
 * Visit rings: a tree's monitoring history drawn the way a trunk keeps its own,
 * one ring per dated visit. The planting day is the centre; each ring sits at a
 * distance proportional to the time since planting, so widely spaced rings mean
 * long gaps between visits. Nothing is drawn that is not a recorded visit.
 */
import type { MonitoringEvent } from "./records";
import type { TreeCondition } from "./tree";
import { daysBetween } from "./tree-history";

export type VisitRing = {
  id: string;
  date: string;
  condition: TreeCondition;
  /** Radius as a share of the outer ring, from PITH (planting day) to 1. */
  radius: number;
};

/** Radius of the planting-day centre, as a share of the outer ring. */
export const PITH = 0.16;
/** Smallest gap kept between neighbouring rings, so close visits stay apart. */
const MIN_GAP = 0.045;

/** Rings ordered from the centre outwards (oldest visit first). */
export function visitRings(plantedOn: string, events: MonitoringEvent[]): VisitRing[] {
  const ordered = [...events].sort((a, b) => a.observedOn.localeCompare(b.observedOn));
  if (ordered.length === 0) return [];
  const span = Math.max(1, daysBetween(plantedOn, ordered.at(-1)!.observedOn));
  const raw = ordered.map((event) =>
    Math.min(1, Math.max(0, daysBetween(plantedOn, event.observedOn) / span)),
  );
  // Keep a minimum gap, then scale back so the outermost ring stays at 1.
  const spaced: number[] = [];
  raw.forEach((value, index) => {
    const floor = index === 0 ? 0 : spaced[index - 1]! + MIN_GAP;
    spaced.push(Math.max(value, floor));
  });
  const outer = Math.max(spaced.at(-1)!, MIN_GAP);
  return ordered.map((event, index) => ({
    id: event.id,
    date: event.observedOn,
    condition: event.condition,
    radius: PITH + (1 - PITH) * (spaced[index]! / outer),
  }));
}

/** A small, stable number from a string, so each tree keeps its own ring shape. */
export function ringSeed(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}

/**
 * An SVG path for one ring: a circle of radius `r` around (cx, cy), gently
 * irregular like wood grain. The shape comes from the tree's seed, so all of
 * a tree's rings share it, as real growth rings do.
 */
export function ringPath(cx: number, cy: number, r: number, seed: number, wobble = 0.028): string {
  const steps = 96;
  const p1 = seed * Math.PI * 2;
  const p2 = seed * 17.3;
  const points: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const k = 1 + wobble * Math.sin(3 * t + p1) + wobble * 0.45 * Math.sin(5 * t + p2);
    const x = cx + r * k * Math.cos(t);
    const y = cy + r * k * Math.sin(t);
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return `${points.join("")}Z`;
}
