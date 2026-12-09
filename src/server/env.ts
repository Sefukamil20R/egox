import "server-only";
import { parseEnv, type ServerEnv } from "./env.schema";

let cached: ServerEnv | undefined;

/** Validated server environment, parsed once per process. Server-only. */
export function getServerEnv(): ServerEnv {
  cached ??= parseEnv(process.env);
  return cached;
}
