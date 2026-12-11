/**
 * Rules for the management dashboard that sit beside the record schemas in
 * `schemas.ts`: status changes, corrections, stale-edit tokens and the
 * vocabulary of the change history.
 */
import { z } from "zod";
import { PROJECT_STATUSES } from "./project";
import { TREE_STATUSES } from "./tree";

/** How a status change came about. Shown in histories and the dashboard. */
export const STATUS_CHANGE_SOURCES = ["created", "update", "visit", "correction"] as const;
export type StatusChangeSource = (typeof STATUS_CHANGE_SOURCES)[number];

export const STATUS_NOTE_MAX = 280;

const optionalNote = z
  .string()
  .trim()
  .max(STATUS_NOTE_MAX, `Must be at most ${STATUS_NOTE_MAX} characters`)
  .optional()
  .transform((value) => (value ? value : undefined));

/** Changing a project's lifecycle stage. A note is optional. */
export const projectStatusChangeSchema = z.object({
  status: z.enum(PROJECT_STATUSES, { error: "Choose a status" }),
  note: optionalNote,
});

/** Correcting a tree's status without a visit. The reason is required. */
export const treeCorrectionSchema = z.object({
  status: z.enum(TREE_STATUSES, { error: "Choose a status" }),
  note: z
    .string({ error: "Explain the correction" })
    .trim()
    .min(5, "Explain the correction in at least 5 characters")
    .max(STATUS_NOTE_MAX, `Must be at most ${STATUS_NOTE_MAX} characters`),
});

/**
 * The record's `updatedAt` when the form was opened. A save is refused if the
 * record has changed since, so one person's edit never silently replaces
 * another's.
 */
export const revisionSchema = z.iso.datetime({ error: "The form is out of date; reload it" });

export const ADMIN_PASSCODE_MAX = 200;
export const loginSchema = z.object({
  passcode: z
    .string({ error: "Enter the passcode" })
    .min(1, "Enter the passcode")
    .max(ADMIN_PASSCODE_MAX, "Enter the passcode"),
});

/** Names of the fields that differ between two versions of a record. */
export function changedFields<T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
  keys: readonly (keyof T & string)[],
): (keyof T & string)[] {
  return keys.filter((key) => key in after && (after[key] ?? null) !== (before[key] ?? null));
}

/** How each kind of status change is named in histories. */
export const STATUS_CHANGE_SOURCE_INFO: Record<StatusChangeSource, { label: string }> = {
  created: { label: "Registered" },
  update: { label: "Status update" },
  visit: { label: "Monitoring visit" },
  correction: { label: "Status correction" },
};

const FIELD_LABELS: Record<string, string> = {
  name: "name",
  summary: "summary",
  description: "description",
  category: "category",
  region: "region",
  locality: "locality",
  latitude: "location",
  longitude: "location",
  startDate: "start date",
  endDate: "end date",
  projectId: "project",
  species: "species",
  commonName: "common name",
  plantedOn: "planting date",
  contributorName: "contributor",
  published: "visibility",
  "visit.observedOn": "visit date",
  "visit.condition": "visit condition",
  "visit.note": "visit note",
  "visit.recordedBy": "visit recorder",
  "visit.removed": "visit history (a visit was removed)",
};

/** "location and species", for a list of changed field names. Coordinates count once. */
export function describeEditedFields(fields: readonly string[]): string {
  const labels = [...new Set(fields.map((f) => FIELD_LABELS[f] ?? f))];
  if (labels.length <= 1) return labels[0] ?? "details";
  return `${labels.slice(0, -1).join(", ")} and ${labels.at(-1)}`;
}
