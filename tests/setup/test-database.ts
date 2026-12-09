import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { migrate } from "drizzle-orm/libsql/migrator";
import { createDatabase, type Database } from "@/server/db/connection";
import { seedDatabase } from "@/server/db/seed";
import { TEST_DB_DIR } from "./global-setup";

/** A fresh, migrated and seeded database file, unique to the calling test file. */
export async function createSeededTestDatabase(): Promise<Database> {
  const file = resolve(TEST_DB_DIR, `${randomUUID()}.db`);
  const db = createDatabase({ url: pathToFileURL(file).href });
  await migrate(db, { migrationsFolder: "./drizzle" });
  await seedDatabase(db);
  return db;
}
