/**
 * Database schema (SQLite / libSQL via Drizzle).
 *
 * Integrity rules live in the database as well as in the Zod schemas: CHECK
 * constraints guard enums and coordinate ranges, so even a buggy caller or a
 * hand-edited row cannot store an invalid category, status or location.
 */
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { ETHIOPIA_BOUNDS, ETHIOPIA_REGIONS } from "@/config/ethiopia";
import { STATUS_CHANGE_SOURCES } from "@/domain/admin";
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from "@/domain/project";
import { TREE_STATUSES } from "@/domain/tree";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
};

/** SQL `IN (...)` list for CHECK constraints, built from the domain constants. */
const sqlList = (values: readonly string[]) =>
  sql.raw(values.map((v) => `'${v.replaceAll("'", "''")}'`).join(", "));

const coordinateChecks = (table: { latitude: unknown; longitude: unknown }, name: string) => {
  const { minLat, maxLat, minLng, maxLng } = ETHIOPIA_BOUNDS;
  return [
    check(
      `${name}_latitude_range`,
      sql`${table.latitude} BETWEEN ${sql.raw(String(minLat))} AND ${sql.raw(String(maxLat))}`,
    ),
    check(
      `${name}_longitude_range`,
      sql`${table.longitude} BETWEEN ${sql.raw(String(minLng))} AND ${sql.raw(String(maxLng))}`,
    ),
  ];
};

export const projects = sqliteTable(
  "projects",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    summary: text("summary").notNull(),
    description: text("description").notNull(),
    category: text("category", { enum: PROJECT_CATEGORIES }).notNull(),
    status: text("status", { enum: PROJECT_STATUSES }).notNull(),
    region: text("region", { enum: ETHIOPIA_REGIONS }).notNull(),
    locality: text("locality").notNull(),
    latitude: real("latitude").notNull(),
    longitude: real("longitude").notNull(),
    startDate: text("start_date"),
    endDate: text("end_date"),
    /** Drafts are visible only in the dashboard until published. */
    published: integer("published", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("projects_category_valid", sql`${t.category} IN (${sqlList(PROJECT_CATEGORIES)})`),
    check("projects_status_valid", sql`${t.status} IN (${sqlList(PROJECT_STATUSES)})`),
    check("projects_region_valid", sql`${t.region} IN (${sqlList(ETHIOPIA_REGIONS)})`),
    ...coordinateChecks(t, "projects"),
    index("projects_status_idx").on(t.status),
    index("projects_category_idx").on(t.category),
  ],
);

export const trees = sqliteTable(
  "trees",
  {
    id: id(),
    publicId: text("public_id").notNull().unique(),
    projectId: text("project_id").references(() => projects.id, { onDelete: "restrict" }),
    species: text("species").notNull(),
    commonName: text("common_name"),
    plantedOn: text("planted_on").notNull(),
    region: text("region", { enum: ETHIOPIA_REGIONS }).notNull(),
    locality: text("locality").notNull(),
    latitude: real("latitude").notNull(),
    longitude: real("longitude").notNull(),
    contributorName: text("contributor_name").notNull(),
    status: text("status", { enum: TREE_STATUSES }).notNull(),
    /** Drafts are visible only in the dashboard until published. */
    published: integer("published", { mode: "boolean" }).notNull().default(true),
    ...timestamps,
  },
  (t) => [
    check("trees_status_valid", sql`${t.status} IN (${sqlList(TREE_STATUSES)})`),
    check("trees_region_valid", sql`${t.region} IN (${sqlList(ETHIOPIA_REGIONS)})`),
    ...coordinateChecks(t, "trees"),
    index("trees_project_idx").on(t.projectId),
  ],
);

export const monitoringEvents = sqliteTable(
  "monitoring_events",
  {
    id: id(),
    treeId: text("tree_id")
      .notNull()
      .references(() => trees.id, { onDelete: "cascade" }),
    observedOn: text("observed_on").notNull(),
    condition: text("condition", { enum: TREE_STATUSES }).notNull(),
    note: text("note").notNull(),
    recordedBy: text("recorded_by").notNull(),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    check("monitoring_condition_valid", sql`${t.condition} IN (${sqlList(TREE_STATUSES)})`),
    index("monitoring_tree_date_idx").on(t.treeId, t.observedOn),
  ],
);

/**
 * History of project and tree status changes. Polymorphic by design
 * (recordType + recordId), so it has no foreign key. `source` says how the
 * change happened: the record was created, its status was updated directly,
 * a monitoring visit set it, or it was corrected by hand (always with a note).
 * Written in the same transaction as the change itself.
 */
export const statusChanges = sqliteTable(
  "status_changes",
  {
    id: id(),
    recordType: text("record_type", { enum: ["project", "tree"] }).notNull(),
    recordId: text("record_id").notNull(),
    fromStatus: text("from_status"),
    toStatus: text("to_status").notNull(),
    changedAt: integer("changed_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    note: text("note"),
    source: text("source", { enum: STATUS_CHANGE_SOURCES }).notNull().default("update"),
  },
  (t) => [
    check("status_changes_record_type_valid", sql`${t.recordType} IN ('project', 'tree')`),
    check("status_changes_source_valid", sql`${t.source} IN (${sqlList(STATUS_CHANGE_SOURCES)})`),
    index("status_changes_record_idx").on(t.recordType, t.recordId, t.changedAt),
    index("status_changes_changed_at_idx").on(t.changedAt),
  ],
);

/**
 * Edits to a record's details (not its status), as the list of fields that
 * changed. Tree histories show them so a changed location or species is never
 * silent. Written in the same transaction as the edit.
 */
export const recordEdits = sqliteTable(
  "record_edits",
  {
    id: id(),
    recordType: text("record_type", { enum: ["project", "tree"] }).notNull(),
    recordId: text("record_id").notNull(),
    changedAt: integer("changed_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
    /** JSON array of field names, e.g. ["latitude","longitude"]. */
    fields: text("fields", { mode: "json" }).$type<string[]>().notNull(),
  },
  (t) => [
    check("record_edits_record_type_valid", sql`${t.recordType} IN ('project', 'tree')`),
    index("record_edits_record_idx").on(t.recordType, t.recordId, t.changedAt),
  ],
);

/**
 * Admin sessions. The browser holds a random token; only its HMAC-SHA256
 * (keyed with SESSION_SECRET) is stored, so a copy of the database cannot be
 * used to sign in, and changing the secret ends every session. Sessions expire
 * 30 days after sign-in and are deleted on sign-out.
 */
export const adminSessions = sqliteTable(
  "admin_sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (t) => [index("admin_sessions_expires_idx").on(t.expiresAt)],
);

/**
 * Fixed-window request counters (assistant, later admin login). Keys are HMACs
 * of client addresses or fixed names such as `site:gemini`; raw IP addresses
 * are never stored. Old windows are deleted as new requests arrive.
 */
export const rateLimits = sqliteTable(
  "rate_limits",
  {
    keyHash: text("key_hash").notNull(),
    bucket: text("bucket").notNull(),
    windowStart: integer("window_start").notNull(),
    count: integer("count").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.keyHash, t.bucket, t.windowStart] }),
    index("rate_limits_window_idx").on(t.windowStart),
  ],
);
