import { describe, expect, it } from "vitest";
import {
  DEFAULT_ASSISTANT_LIMITS,
  DEFAULT_DATABASE_URL,
  DEFAULT_MAP_STYLE_URL,
  DEV_DEFAULT_BASE_URL,
  EnvValidationError,
  RECOMMENDED_GEMINI_MODEL,
  describeEnv,
  parseEnv,
} from "./env.schema";

const VALID_PASSCODE = "correct-horse-battery"; // 21 chars
const VALID_SECRET = "s".repeat(32);

describe("parseEnv", () => {
  it("applies safe defaults for an empty development environment", () => {
    const env = parseEnv({ NODE_ENV: "development" });

    expect(env.appBaseUrl).toEqual({ origin: DEV_DEFAULT_BASE_URL, source: "development-default" });
    expect(env.database).toEqual({
      url: DEFAULT_DATABASE_URL,
      authToken: undefined,
      hostedUrlIgnored: false,
    });
    expect(env.admin).toEqual({ enabled: false, reason: "ADMIN_PASSCODE is not set" });
    expect(env.gemini).toEqual({ configured: false, reason: "GEMINI_API_KEY is not set" });
    expect(env.trustProxy).toBe(false);
    expect(env.mapStyleUrl).toBe(DEFAULT_MAP_STYLE_URL);
  });

  it("treats blank values from .env files as unset", () => {
    const env = parseEnv({
      NODE_ENV: "development",
      APP_BASE_URL: "",
      DATABASE_URL: "  ",
      ADMIN_PASSCODE: "",
      TRUST_PROXY: "",
      MAP_STYLE_URL: "",
    });

    expect(env.appBaseUrl?.source).toBe("development-default");
    expect(env.database.url).toBe(DEFAULT_DATABASE_URL);
    expect(env.admin.enabled).toBe(false);
    expect(env.trustProxy).toBe(false);
  });

  describe("hosted database guard", () => {
    const HOSTED = { DATABASE_URL: "libsql://egox-example.turso.io", DATABASE_AUTH_TOKEN: "token" };

    it("uses the local file outside production, leaving hosted credentials unused", () => {
      for (const NODE_ENV of ["development", "test"]) {
        const env = parseEnv({ NODE_ENV, ...HOSTED });
        expect(env.database).toEqual({
          url: DEFAULT_DATABASE_URL,
          authToken: undefined,
          hostedUrlIgnored: true,
        });
        expect(describeEnv(env).join("\n")).toContain("not used outside production");
      }
    });

    it("connects to a hosted database outside production only on explicit opt-in", () => {
      const env = parseEnv({ NODE_ENV: "development", ALLOW_REMOTE_DATABASE: "true", ...HOSTED });
      expect(env.database).toEqual({
        url: HOSTED.DATABASE_URL,
        authToken: "token",
        hostedUrlIgnored: false,
      });
    });

    it("uses DATABASE_URL as given in production", () => {
      const env = parseEnv({ NODE_ENV: "production", ...HOSTED });
      expect(env.database.url).toBe(HOSTED.DATABASE_URL);
      expect(env.database.authToken).toBe("token");
      expect(describeEnv(env).join("\n")).toContain("Database: hosted libSQL");
    });

    it("keeps an explicit local file in every environment", () => {
      const env = parseEnv({ NODE_ENV: "development", DATABASE_URL: "file:./data/other.db" });
      expect(env.database.url).toBe("file:./data/other.db");
    });

    it("rejects an opt-in value that is not true or false", () => {
      expect(() => parseEnv({ NODE_ENV: "development", ALLOW_REMOTE_DATABASE: "yes" })).toThrow(
        EnvValidationError,
      );
    });
  });

  describe("APP_BASE_URL", () => {
    it("normalizes a configured origin and drops a trailing slash", () => {
      const env = parseEnv({ NODE_ENV: "production", APP_BASE_URL: "https://egox.example/" });
      expect(env.appBaseUrl).toEqual({ origin: "https://egox.example", source: "configured" });
    });

    it("accepts a LAN address with a port for phone QR testing", () => {
      const env = parseEnv({ NODE_ENV: "development", APP_BASE_URL: "http://192.168.1.20:3000" });
      expect(env.appBaseUrl?.origin).toBe("http://192.168.1.20:3000");
    });

    it("is null in production when unset, with no fallback to a guessed host", () => {
      expect(parseEnv({ NODE_ENV: "production" }).appBaseUrl).toBeNull();
    });

    it.each([
      ["a path", "https://egox.example/app"],
      ["a query string", "https://egox.example/?a=1"],
      ["a non-http protocol", "ftp://egox.example"],
      ["a relative value", "egox.example"],
    ])("rejects %s", (_label, value) => {
      expect(() => parseEnv({ NODE_ENV: "production", APP_BASE_URL: value })).toThrow(
        EnvValidationError,
      );
    });
  });

  describe("admin configuration fails closed", () => {
    it("enables admin only when passcode and secret are both strong enough", () => {
      const env = parseEnv({ ADMIN_PASSCODE: VALID_PASSCODE, SESSION_SECRET: VALID_SECRET });
      expect(env.admin).toEqual({
        enabled: true,
        passcode: VALID_PASSCODE,
        sessionSecret: VALID_SECRET,
      });
    });

    it.each([
      [{ ADMIN_PASSCODE: "short" }, "ADMIN_PASSCODE must be at least 12 characters"],
      [{ ADMIN_PASSCODE: VALID_PASSCODE }, "SESSION_SECRET is not set"],
      [
        { ADMIN_PASSCODE: VALID_PASSCODE, SESSION_SECRET: "too-short" },
        "SESSION_SECRET must be at least 32 characters",
      ],
    ])("stays disabled for %o", (input, reason) => {
      expect(parseEnv(input).admin).toEqual({ enabled: false, reason });
    });
  });

  describe("Gemini configuration", () => {
    it("is configured only with both key and model", () => {
      const env = parseEnv({ GEMINI_API_KEY: "key", GEMINI_MODEL: "model-name" });
      expect(env.gemini).toEqual({ configured: true, apiKey: "key", model: "model-name" });
    });

    it("reports a missing model instead of guessing one", () => {
      expect(parseEnv({ GEMINI_API_KEY: "key" }).gemini).toEqual({
        configured: false,
        reason: "GEMINI_MODEL is not set",
      });
    });
  });

  it("parses TRUST_PROXY strictly", () => {
    expect(parseEnv({ TRUST_PROXY: "true" }).trustProxy).toBe(true);
    expect(() => parseEnv({ TRUST_PROXY: "yes" })).toThrow(EnvValidationError);
  });

  it("requires the map style URL to be absolute https", () => {
    const custom = "https://maps.example/styles/brand.json";
    expect(parseEnv({ MAP_STYLE_URL: custom }).mapStyleUrl).toBe(custom);
    expect(() => parseEnv({ MAP_STYLE_URL: "http://maps.example/style.json" })).toThrow(
      EnvValidationError,
    );
    expect(() => parseEnv({ MAP_STYLE_URL: "/style.json" })).toThrow(EnvValidationError);
  });

  it("rejects an unknown NODE_ENV", () => {
    expect(() => parseEnv({ NODE_ENV: "staging" })).toThrow(EnvValidationError);
  });
});

describe("describeEnv", () => {
  it("never includes secret values in the startup summary", () => {
    const env = parseEnv({
      ADMIN_PASSCODE: VALID_PASSCODE,
      SESSION_SECRET: VALID_SECRET,
      GEMINI_API_KEY: "super-secret-api-key",
      GEMINI_MODEL: "model-name",
      DATABASE_AUTH_TOKEN: "secret-db-token",
    });
    const summary = describeEnv(env).join("\n");

    expect(summary).not.toContain(VALID_PASSCODE);
    expect(summary).not.toContain(VALID_SECRET);
    expect(summary).not.toContain("super-secret-api-key");
    expect(summary).not.toContain("secret-db-token");
    expect(summary).toContain("Admin: enabled");
  });

  it("warns that the development default cannot be scanned by phones", () => {
    const summary = describeEnv(parseEnv({ NODE_ENV: "development" })).join("\n");
    expect(summary).toMatch(/phones cannot open localhost/);
  });
});

describe("assistant settings", () => {
  it("default the app caps and fall back to SESSION_SECRET for hashing", () => {
    const env = parseEnv({ SESSION_SECRET: "x".repeat(32) });
    expect(env.assistantLimits).toEqual(DEFAULT_ASSISTANT_LIMITS);
    expect(env.rateLimitSecret).toBe("x".repeat(32));
    expect(parseEnv({}).rateLimitSecret).toBeNull();
  });

  it("accept configured caps and reject invalid ones", () => {
    const env = parseEnv({
      ASSISTANT_MAX_RPM: "5",
      ASSISTANT_MAX_RPD: "100",
      ASSISTANT_VISITOR_RPM: "2",
    });
    expect(env.assistantLimits).toEqual({ maxPerMinute: 5, maxPerDay: 100, visitorPerMinute: 2 });
    expect(() => parseEnv({ ASSISTANT_MAX_RPM: "0" })).toThrow(EnvValidationError);
    expect(() => parseEnv({ ASSISTANT_MAX_RPD: "lots" })).toThrow(EnvValidationError);
  });

  it("describe the caps and proxy trust without printing secrets", () => {
    const lines = describeEnv(
      parseEnv({ GEMINI_API_KEY: "AIza-secret-key", GEMINI_MODEL: RECOMMENDED_GEMINI_MODEL }),
    ).join("\n");
    expect(lines).toContain("Gemini (gemini-3.5-flash-lite)");
    expect(lines).toContain("keep below the limits in Google AI Studio");
    expect(lines).toContain("TRUST_PROXY=false");
    expect(lines).not.toContain("AIza-secret-key");
  });
});
