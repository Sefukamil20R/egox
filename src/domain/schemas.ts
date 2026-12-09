/**
 * Input schemas: the single definition of a valid project, tree and monitoring
 * event. The same schemas validate seed data, admin form submissions and server
 * actions, so the rules cannot drift between layers.
 */
import { z } from "zod";
import { ETHIOPIA_BOUNDS, ETHIOPIA_REGIONS } from "@/config/ethiopia";
import { isCalendarDate } from "./calendar-date";
import { PROJECT_SLUG_PATTERN, TREE_PUBLIC_ID_PATTERN } from "./identifiers";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "./project";
import { TREE_STATUSES } from "./tree";

const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `Must be at least ${min} characters`)
    .max(max, `Must be at most ${max} characters`);

export const calendarDateSchema = z
  .string()
  .trim()
  .refine(isCalendarDate, "Must be a valid date (YYYY-MM-DD)");

const latitude = z
  .number({ error: "Latitude must be a number" })
  .min(ETHIOPIA_BOUNDS.minLat, "Latitude must be within Ethiopia (about 3.4° to 14.9° N)")
  .max(ETHIOPIA_BOUNDS.maxLat, "Latitude must be within Ethiopia (about 3.4° to 14.9° N)");

const longitude = z
  .number({ error: "Longitude must be a number" })
  .min(ETHIOPIA_BOUNDS.minLng, "Longitude must be within Ethiopia (about 33.0° to 48.0° E)")
  .max(ETHIOPIA_BOUNDS.maxLng, "Longitude must be within Ethiopia (about 33.0° to 48.0° E)");

/** A display name for a fictional person or group. Contact details are never collected. */
const displayName = text(2, 60).refine(
  (value) => !/@|\d{6,}/.test(value),
  "Use a display name only; do not enter email addresses or phone numbers",
);

export const projectSlugSchema = z
  .string()
  .regex(PROJECT_SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens")
  .max(80);

export const treePublicIdSchema = z.string().regex(TREE_PUBLIC_ID_PATTERN);

export const projectInputSchema = z
  .object({
    name: text(3, 90),
    summary: text(20, 200),
    description: text(40, 4000),
    category: z.enum(PROJECT_CATEGORIES, { error: "Choose a category" }),
    status: z.enum(PROJECT_STATUSES, { error: "Choose a status" }),
    region: z.enum(ETHIOPIA_REGIONS, { error: "Choose a region" }),
    locality: text(2, 80),
    latitude,
    longitude,
    startDate: calendarDateSchema.optional(),
    endDate: calendarDateSchema.optional(),
  })
  .refine((p) => !p.startDate || !p.endDate || p.endDate >= p.startDate, {
    message: "End date cannot be before the start date",
    path: ["endDate"],
  });
export type ProjectInput = z.infer<typeof projectInputSchema>;

export const treeInputSchema = z.object({
  projectId: z.string().min(1).optional(),
  species: text(3, 80),
  commonName: text(2, 60).optional(),
  plantedOn: calendarDateSchema,
  region: z.enum(ETHIOPIA_REGIONS, { error: "Choose a region" }),
  locality: text(2, 80),
  latitude,
  longitude,
  contributorName: displayName,
  status: z.enum(TREE_STATUSES, { error: "Choose a status" }),
});
export type TreeInput = z.infer<typeof treeInputSchema>;

export const monitoringEventInputSchema = z.object({
  observedOn: calendarDateSchema,
  condition: z.enum(TREE_STATUSES, { error: "Choose the observed condition" }),
  note: text(5, 500),
  recordedBy: displayName,
});
export type MonitoringEventInput = z.infer<typeof monitoringEventInputSchema>;
