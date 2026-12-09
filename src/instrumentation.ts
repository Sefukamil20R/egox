/**
 * Runs once when the Next.js server starts. Validating the environment here
 * makes a misconfiguration fail at boot instead of on the first request, and
 * prints which optional features are active (never secret values).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { parseEnv, describeEnv } = await import("./server/env.schema");
  const env = parseEnv(process.env);
  for (const line of describeEnv(env)) {
    console.info(`[e-gox] ${line}`);
  }
}
