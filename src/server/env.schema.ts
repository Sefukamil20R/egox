/**
 * Environment parsing for E-GOX.
 *
 * This module is pure (no process.env access, no side effects) so it can be
 * unit-tested with explicit inputs. `env.ts` applies it to process.env once.
 *
 * Policy:
 * - Malformed values (an invalid URL, an unknown NODE_ENV) throw at startup.
 * - Missing optional features degrade with a stated reason instead of crashing:
 *   admin stays disabled (fails closed), the assistant runs in retrieval-only mode,
 *   and QR generation reports a configuration error in production.
 * - APP_BASE_URL is the only source for absolute public URLs. Request Host
 *   headers are never used to build them.
 * - Outside production, a hosted DATABASE_URL is ignored in favour of the local
 *   file unless ALLOW_REMOTE_DATABASE=true, so local work can never write to the
 *   hosted database by accident. Production uses DATABASE_URL as given.
 */
import { z } from "zod";

export const DEV_DEFAULT_BASE_URL = "http://localhost:3000";
export const DEFAULT_DATABASE_URL = "file:./data/egox.db";
/** OpenFreeMap vector style (OpenStreetMap data, no API key). */
export const DEFAULT_MAP_STYLE_URL = "https://tiles.openfreemap.org/styles/positron";
export const MIN_ADMIN_PASSCODE_LENGTH = 12;
export const MIN_SESSION_SECRET_LENGTH = 32;
export const RECOMMENDED_GEMINI_MODEL = "gemini-3.5-flash-lite";
/**
 * Application caps on Gemini calls. They protect the free-tier quota and must be
 * set below the limits Google AI Studio shows for the project, which vary by
 * model and account. They are not a guarantee against charges if billing is
 * ever linked to the Google project.
 */
export const DEFAULT_ASSISTANT_LIMITS = { maxPerMinute: 8, maxPerDay: 200, visitorPerMinute: 6 };

/** True for a hosted libSQL address (libsql://, https://, wss://), false for local files. */
export function isHostedDatabaseUrl(url: string): boolean {
  return /^(libsql|https?|wss?):/i.test(url.trim());
}

/** `.env` files often contain `KEY=` with no value; treat that as unset. */
const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = z.preprocess(blankToUndefined, z.string().trim().optional());

const baseUrl = z.preprocess(
  blankToUndefined,
  z
    .url({ protocol: /^https?$/, error: "must be an absolute http(s) URL" })
    .superRefine((value, ctx) => {
      // Zod runs refinements even after the url() check has failed, so guard
      // here instead of letting `new URL` throw an unformatted TypeError.
      if (!URL.canParse(value)) return;
      const url = new URL(value);
      if (url.pathname !== "/" || url.search || url.hash) {
        ctx.addIssue({
          code: "custom",
          message: "must be an origin only (no path, query or fragment), e.g. https://egox.example",
        });
      }
    })
    .transform((value) => new URL(value).origin)
    .optional(),
);

/** A MapLibre style document. Public by design: it is sent to the browser. */
const styleUrl = z.preprocess(
  blankToUndefined,
  z
    .url({ protocol: /^https$/, error: "must be an absolute https URL" })
    .default(DEFAULT_MAP_STYLE_URL),
);

const positiveInt = (fallback: number) =>
  z.preprocess(
    blankToUndefined,
    z.coerce
      .number({ error: "must be a whole number" })
      .int("must be a whole number")
      .min(1, "must be at least 1")
      .max(100_000)
      .default(fallback),
  );

const rawEnvSchema = z.object({
  NODE_ENV: z.preprocess(
    blankToUndefined,
    z.enum(["development", "production", "test"]).default("development"),
  ),
  APP_BASE_URL: baseUrl,
  DATABASE_URL: z.preprocess(blankToUndefined, z.string().trim().default(DEFAULT_DATABASE_URL)),
  DATABASE_AUTH_TOKEN: optionalText,
  ALLOW_REMOTE_DATABASE: z.preprocess(
    blankToUndefined,
    z
      .enum(["true", "false"], { error: 'must be "true" or "false"' })
      .default("false")
      .transform((value) => value === "true"),
  ),
  ADMIN_PASSCODE: optionalText,
  SESSION_SECRET: optionalText,
  GEMINI_API_KEY: optionalText,
  GEMINI_MODEL: optionalText,
  ASSISTANT_MAX_RPM: positiveInt(DEFAULT_ASSISTANT_LIMITS.maxPerMinute),
  ASSISTANT_MAX_RPD: positiveInt(DEFAULT_ASSISTANT_LIMITS.maxPerDay),
  ASSISTANT_VISITOR_RPM: positiveInt(DEFAULT_ASSISTANT_LIMITS.visitorPerMinute),
  RATE_LIMIT_SECRET: optionalText,
  TRUST_PROXY: z.preprocess(
    blankToUndefined,
    z
      .enum(["true", "false"], { error: 'must be "true" or "false"' })
      .default("false")
      .transform((value) => value === "true"),
  ),
  MAP_STYLE_URL: styleUrl,
});

export type AppBaseUrl = {
  origin: string;
  source: "configured" | "development-default";
};

export type AdminConfig =
  { enabled: true; passcode: string; sessionSecret: string } | { enabled: false; reason: string };

export type GeminiConfig =
  { configured: true; apiKey: string; model: string } | { configured: false; reason: string };

export type AssistantLimits = { maxPerMinute: number; maxPerDay: number; visitorPerMinute: number };

export type ServerEnv = {
  nodeEnv: "development" | "production" | "test";
  isProduction: boolean;
  /** null only in production when APP_BASE_URL is unset: QR generation must report this. */
  appBaseUrl: AppBaseUrl | null;
  database: {
    url: string;
    authToken: string | undefined;
    /** True when a hosted DATABASE_URL was set but ignored outside production. */
    hostedUrlIgnored: boolean;
  };
  admin: AdminConfig;
  gemini: GeminiConfig;
  assistantLimits: AssistantLimits;
  /** Key for hashing client addresses in rate limits; null means a random per-process key. */
  rateLimitSecret: string | null;
  trustProxy: boolean;
  mapStyleUrl: string;
};

export class EnvValidationError extends Error {
  constructor(details: string) {
    super(`Invalid environment configuration:\n${details}`);
    this.name = "EnvValidationError";
  }
}

function resolveAdmin(passcode: string | undefined, secret: string | undefined): AdminConfig {
  if (!passcode) return { enabled: false, reason: "ADMIN_PASSCODE is not set" };
  if (passcode.length < MIN_ADMIN_PASSCODE_LENGTH) {
    return {
      enabled: false,
      reason: `ADMIN_PASSCODE must be at least ${MIN_ADMIN_PASSCODE_LENGTH} characters`,
    };
  }
  if (!secret) return { enabled: false, reason: "SESSION_SECRET is not set" };
  if (secret.length < MIN_SESSION_SECRET_LENGTH) {
    return {
      enabled: false,
      reason: `SESSION_SECRET must be at least ${MIN_SESSION_SECRET_LENGTH} characters`,
    };
  }
  return { enabled: true, passcode, sessionSecret: secret };
}

function resolveGemini(apiKey: string | undefined, model: string | undefined): GeminiConfig {
  if (!apiKey) return { configured: false, reason: "GEMINI_API_KEY is not set" };
  if (!model) return { configured: false, reason: "GEMINI_MODEL is not set" };
  return { configured: true, apiKey, model };
}

export function parseEnv(raw: Record<string, string | undefined>): ServerEnv {
  const result = rawEnvSchema.safeParse(raw);
  if (!result.success) {
    throw new EnvValidationError(z.prettifyError(result.error));
  }
  const env = result.data;
  const isProduction = env.NODE_ENV === "production";

  let appBaseUrl: AppBaseUrl | null = null;
  if (env.APP_BASE_URL) {
    appBaseUrl = { origin: env.APP_BASE_URL, source: "configured" };
  } else if (!isProduction) {
    appBaseUrl = { origin: DEV_DEFAULT_BASE_URL, source: "development-default" };
  }

  // Outside production a hosted database needs an explicit opt-in; otherwise
  // the local file is used and the hosted credentials are left unused.
  const hostedUrlIgnored =
    !isProduction && isHostedDatabaseUrl(env.DATABASE_URL) && !env.ALLOW_REMOTE_DATABASE;
  const database = hostedUrlIgnored
    ? { url: DEFAULT_DATABASE_URL, authToken: undefined, hostedUrlIgnored }
    : { url: env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN, hostedUrlIgnored };

  return {
    nodeEnv: env.NODE_ENV,
    isProduction,
    appBaseUrl,
    database,
    admin: resolveAdmin(env.ADMIN_PASSCODE, env.SESSION_SECRET),
    gemini: resolveGemini(env.GEMINI_API_KEY, env.GEMINI_MODEL),
    assistantLimits: {
      maxPerMinute: env.ASSISTANT_MAX_RPM,
      maxPerDay: env.ASSISTANT_MAX_RPD,
      visitorPerMinute: env.ASSISTANT_VISITOR_RPM,
    },
    rateLimitSecret: env.RATE_LIMIT_SECRET ?? env.SESSION_SECRET ?? null,
    trustProxy: env.TRUST_PROXY,
    mapStyleUrl: env.MAP_STYLE_URL,
  };
}

/** Human-readable startup summary. Never includes secret values. */
export function describeEnv(env: ServerEnv): string[] {
  const baseUrlLine = env.appBaseUrl
    ? `Public base URL: ${env.appBaseUrl.origin}` +
      (env.appBaseUrl.source === "development-default"
        ? " (development default; phones cannot open localhost, so QR codes will not scan)"
        : "")
    : "Public base URL: NOT SET. QR codes and canonical links are unavailable until APP_BASE_URL is configured";

  return [
    `Environment: ${env.nodeEnv}`,
    `Client addresses: ${env.trustProxy ? "from X-Forwarded-For (TRUST_PROXY=true)" : "not available; visitor rate limits are shared (TRUST_PROXY=false)"}`,
    baseUrlLine,
    env.database.hostedUrlIgnored
      ? "Database: local file (DATABASE_URL points at a hosted database, which is not used outside production unless ALLOW_REMOTE_DATABASE=true)"
      : `Database: ${isHostedDatabaseUrl(env.database.url) ? "hosted libSQL" : "local file"}`,
    env.admin.enabled ? "Admin: enabled" : `Admin: disabled (${env.admin.reason})`,
    env.gemini.configured
      ? `Assistant: Gemini (${env.gemini.model}); app caps ${env.assistantLimits.maxPerMinute}/min, ${env.assistantLimits.maxPerDay}/day (keep below the limits in Google AI Studio)`
      : `Assistant: retrieval-only mode (${env.gemini.reason})`,
  ];
}
