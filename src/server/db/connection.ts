/**
 * Database connection factory. Deliberately free of `server-only` and of
 * environment access so that CLI scripts (migrate, seed) and integration tests
 * can use it with explicit settings. App code uses `getDb()` from `./index`.
 */
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDatabase>;

export function createDatabase({ url, authToken }: { url: string; authToken?: string }) {
  if (url.startsWith("file:")) {
    // libSQL creates the file but not its directory.
    const path = url.startsWith("file:///") ? fileURLToPath(url) : url.slice("file:".length);
    mkdirSync(dirname(path), { recursive: true });
  }
  const client = createClient({ url, authToken });
  const db = drizzle(client, { schema });
  return Object.assign(db, { close: () => client.close() });
}
