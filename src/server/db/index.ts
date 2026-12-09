import "server-only";
import { connection } from "next/server";
import { getServerEnv } from "@/server/env";
import { createDatabase, type Database } from "./connection";

// One connection per server process. In development, Next.js hot reloading
// re-evaluates modules, so the instance is kept on globalThis to avoid leaking
// a new connection on every edit.
const globalForDb = globalThis as unknown as { egoxDb?: Database };

/**
 * The app's database handle. Awaiting `connection()` first opts the caller out
 * of build-time prerendering, so pages always read current data per request and
 * the build never needs a database (decision D-07).
 */
export async function getDb(): Promise<Database> {
  await connection();
  if (!globalForDb.egoxDb) {
    const { database } = getServerEnv();
    globalForDb.egoxDb = createDatabase({ url: database.url, authToken: database.authToken });
  }
  return globalForDb.egoxDb;
}

export type { Database };
