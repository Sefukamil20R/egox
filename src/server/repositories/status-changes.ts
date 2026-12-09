import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { StatusChange } from "@/domain/records";
import type { Database } from "@/server/db/connection";
import { statusChanges } from "@/server/db/schema";

export async function listStatusChanges(
  db: Database,
  record: { type: "project" | "tree"; id: string },
): Promise<StatusChange[]> {
  const rows = await db
    .select()
    .from(statusChanges)
    .where(and(eq(statusChanges.recordType, record.type), eq(statusChanges.recordId, record.id)))
    .orderBy(desc(statusChanges.changedAt));
  return rows.map((row) => ({ ...row, changedAt: row.changedAt.toISOString() }));
}
