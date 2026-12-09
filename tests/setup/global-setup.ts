import { mkdirSync, rmSync } from "node:fs";

export const TEST_DB_DIR = "data/.test";

/**
 * Runs once per Vitest run, before any test worker starts.
 *
 * On Windows, @libsql/client keeps the database file handle open after
 * `close()` until the process exits, so a test cannot delete its own database
 * file. Each test file creates a uniquely named database in data/.test, and the
 * previous run's files (no longer locked) are cleared here.
 */
export default function setup() {
  rmSync(TEST_DB_DIR, { recursive: true, force: true });
  mkdirSync(TEST_DB_DIR, { recursive: true });
}
