import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { RecordEdit, StatusChange } from "@/domain/records";
import type { Database } from "@/server/db/connection";
import { recordEdits, statusChanges } from "@/server/db/schema";

type RecordRef = { type: "project" | "tree"; id: string };

export async function listStatusChanges(db: Database, record: RecordRef): Promise<StatusChange[]> {
  const rows = await db
    .select()
    .from(statusChanges)
    .where(and(eq(statusChanges.recordType, record.type), eq(statusChanges.recordId, record.id)))
    .orderBy(desc(statusChanges.changedAt));
  return rows.map((row) => ({ ...row, changedAt: row.changedAt.toISOString() }));
}

export async function listRecordEdits(db: Database, record: RecordRef): Promise<RecordEdit[]> {
  const rows = await db
    .select()
    .from(recordEdits)
    .where(and(eq(recordEdits.recordType, record.type), eq(recordEdits.recordId, record.id)))
    .orderBy(desc(recordEdits.changedAt));
  return rows.map((row) => ({ ...row, changedAt: row.changedAt.toISOString() }));
}
