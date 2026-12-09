/**
 * Database CLI.
 *
 *   npm run db:migrate   apply pending migrations
 *   npm run db:setup     migrate, then load sample data only if the database is empty
 *   npm run db:reset     migrate, then REPLACE all data with the sample dataset
 *
 * Reads DATABASE_URL / DATABASE_AUTH_TOKEN from the environment or .env.local,
 * with the same validation and defaults as the app.
 */
import { existsSync } from "node:fs";
import { count } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { createDatabase } from "../src/server/db/connection";
import { projects } from "../src/server/db/schema";
import { seedDatabase } from "../src/server/db/seed";
import { parseEnv } from "../src/server/env.schema";

const command = process.argv[2];
if (!["migrate", "setup", "reset"].includes(command ?? "")) {
  console.error("Usage: tsx scripts/db.mts <migrate|setup|reset>");
  process.exit(1);
}

// Values already in the environment win over .env.local (Node's loadEnvFile does not override).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const env = parseEnv(process.env);
const db = createDatabase(env.database);
const target = env.database.url.startsWith("file:") ? env.database.url : "remote libSQL database";

try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.info(`Migrations applied (${target}).`);

  if (command === "setup") {
    const [row] = await db.select({ total: count() }).from(projects);
    if ((row?.total ?? 0) > 0) {
      console.info(
        "Database already has data; sample data not loaded. Use db:reset to replace it.",
      );
    } else {
      const result = await seedDatabase(db);
      console.info(`Loaded sample data: ${result.projects} projects, ${result.trees} trees.`);
    }
  }

  if (command === "reset") {
    const result = await seedDatabase(db);
    console.info(
      `Replaced all data with sample data: ${result.projects} projects, ${result.trees} trees.`,
    );
  }
} finally {
  db.close();
}
