/**
 * Database CLI.
 *
 *   npm run db:migrate   apply pending migrations
 *   npm run db:setup     migrate, then load sample data only if the database is empty
 *   npm run db:reset     migrate, then REPLACE all data with the sample dataset
 *
 *   npm run db:remote:migrate / db:remote:setup   the same, against the hosted database
 *
 * Reads DATABASE_URL / DATABASE_AUTH_TOKEN from the environment or .env.local,
 * with the same validation and defaults as the app.
 *
 * Safety: without --remote these commands only ever touch a local database file;
 * a hosted DATABASE_URL is ignored (see env.schema.ts). With --remote they require
 * a hosted DATABASE_URL. `reset` is refused against a hosted database in all cases.
 * Database addresses and tokens are never printed.
 */
import { existsSync } from "node:fs";
import { count } from "drizzle-orm";
import { migrate } from "drizzle-orm/libsql/migrator";
import { createDatabase } from "../src/server/db/connection";
import { projects } from "../src/server/db/schema";
import { seedDatabase } from "../src/server/db/seed";
import { isHostedDatabaseUrl, parseEnv } from "../src/server/env.schema";

const [command, ...flags] = process.argv.slice(2);
const remote = flags.includes("--remote");
if (
  !["migrate", "setup", "reset"].includes(command ?? "") ||
  flags.some((flag) => flag !== "--remote")
) {
  console.error("Usage: tsx scripts/db.mts <migrate|setup|reset> [--remote]");
  process.exit(1);
}

function refuse(message: string): never {
  console.error(message);
  process.exit(1);
}

// Values already in the environment win over .env.local (Node's loadEnvFile does not override).
if (existsSync(".env.local")) process.loadEnvFile(".env.local");
// The hosted database is reachable only when asked for by name.
process.env.ALLOW_REMOTE_DATABASE = remote ? "true" : "false";

const env = parseEnv(process.env);
const hosted = isHostedDatabaseUrl(env.database.url);

if (command === "reset" && hosted) {
  refuse(
    "Refused: db:reset replaces all data and never runs against a hosted database. " +
      "Use it only with a local database file.",
  );
}
if (remote && !hosted) {
  refuse(
    "Refused: --remote was given, but DATABASE_URL is not a hosted database. " +
      "Set DATABASE_URL and DATABASE_AUTH_TOKEN for the hosted database first.",
  );
}
if (!remote && hosted) {
  refuse(
    "Refused: DATABASE_URL points at a hosted database. Local commands only touch local files; " +
      "use npm run db:remote:migrate or db:remote:setup to work on the hosted database on purpose.",
  );
}
if (env.database.hostedUrlIgnored) {
  console.info(
    `DATABASE_URL points at a hosted database; it is not used here. Using ${env.database.url}.`,
  );
}

const db = createDatabase(env.database);
const target = hosted ? "hosted database" : env.database.url;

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
