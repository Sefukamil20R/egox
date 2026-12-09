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
 */
import { z } from "zod";

export const DEV_DEFAULT_BASE_URL = "http://localhost:3000";
export const DEFAULT_DATABASE_URL = "file:./data/egox.db";
export const DEFAULT_MAP_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const MIN_ADMIN_PASSCODE_LENGTH = 12;
export const MIN_SESSION_SECRET_LENGTH = 32;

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

const tileUrl = z.preprocess(
  blankToUndefined,
  z
    .url({ protocol: /^https$/, error: "must be an absolute https URL" })
    .refine((value) => ["{z}", "{x}", "{y}"].every((token) => decodeURI(value).includes(token)), {
      message: "must contain the {z}, {x} and {y} placeholders",
    })
    .transform((value) => decodeURI(value))
    .default(DEFAULT_MAP_TILE_URL),
);

const rawEnvSchema = z.object({
  NODE_ENV: z.preprocess(
    blankToUndefined,
    z.enum(["development", "production", "test"]).default("development"),
  ),
  APP_BASE_URL: baseUrl,
  DATABASE_URL: z.preprocess(blankToUndefined, z.string().trim().default(DEFAULT_DATABASE_URL)),
  DATABASE_AUTH_TOKEN: optionalText,
  ADMIN_PASSCODE: optionalText,
  SESSION_SECRET: optionalText,
  GEMINI_API_KEY: optionalText,
  GEMINI_MODEL: optionalText,
  TRUST_PROXY: z.preprocess(
    blankToUndefined,
    z
      .enum(["true", "false"], { error: 'must be "true" or "false"' })
      .default("false")
      .transform((value) => value === "true"),
  ),
  MAP_TILE_URL: tileUrl,
});

export type AppBaseUrl = {
  origin: string;
  source: "configured" | "development-default";
};

export type AdminConfig =
  { enabled: true; passcode: string; sessionSecret: string } | { enabled: false; reason: string };

export type GeminiConfig =
  { configured: true; apiKey: string; model: string } | { configured: false; reason: string };

export type ServerEnv = {
  nodeEnv: "development" | "production" | "test";
  isProduction: boolean;
  /** null only in production when APP_BASE_URL is unset: QR generation must report this. */
  appBaseUrl: AppBaseUrl | null;
  database: { url: string; authToken: string | undefined };
  admin: AdminConfig;
  gemini: GeminiConfig;
  trustProxy: boolean;
  mapTileUrl: string;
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

  return {
    nodeEnv: env.NODE_ENV,
    isProduction,
    appBaseUrl,
    database: { url: env.DATABASE_URL, authToken: env.DATABASE_AUTH_TOKEN },
    admin: resolveAdmin(env.ADMIN_PASSCODE, env.SESSION_SECRET),
    gemini: resolveGemini(env.GEMINI_API_KEY, env.GEMINI_MODEL),
    trustProxy: env.TRUST_PROXY,
    mapTileUrl: env.MAP_TILE_URL,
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
    baseUrlLine,
    `Database: ${env.database.url.startsWith("file:") ? "local file" : "remote libSQL"}`,
    env.admin.enabled ? "Admin: enabled" : `Admin: disabled (${env.admin.reason})`,
    env.gemini.configured
      ? `Assistant: Gemini (${env.gemini.model})`
      : `Assistant: retrieval-only mode (${env.gemini.reason})`,
  ];
}
