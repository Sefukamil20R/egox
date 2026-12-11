import type { NextConfig } from "next";

const isProduction = process.env.NODE_ENV === "production";

/** Origins the browser may reach: the map style, its tiles, glyphs and sprites. */
function mapOrigins(): string[] {
  const origins = new Set(["https://tiles.openfreemap.org"]);
  try {
    if (process.env.MAP_STYLE_URL) origins.add(new URL(process.env.MAP_STYLE_URL).origin);
  } catch {
    // An invalid MAP_STYLE_URL is reported by the server environment check.
  }
  return [...origins];
}

/**
 * Content-Security-Policy. Next.js inlines its bootstrap scripts, so scripts
 * allow 'unsafe-inline' (a nonce would make every page dynamic); everything
 * else is limited to this site and the map provider. MapLibre runs its
 * renderer in a blob: worker. Development also needs 'unsafe-eval'.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isProduction ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${mapOrigins().join(" ")}`,
  "font-src 'self' data:",
  `connect-src 'self' ${mapOrigins().join(" ")}`,
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(isProduction
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Compile-time checking of internal links: a mistyped route fails the build
  // instead of becoming a dead link.
  typedRoutes: true,
  // The assistant reads its curated knowledge files at runtime.
  outputFileTracingIncludes: {
    "/api/assistant": ["./content/knowledge/**/*"],
    "/assistant": ["./content/knowledge/**/*"],
    "/about": ["./content/knowledge/**/*"],
    // Link-preview images read their headline font at request time.
    "/**/opengraph-image*": ["./src/server/og/fonts/**/*"],
    "/opengraph-image": ["./src/server/og/fonts/**/*"],
    // Dashboard saves check coordinates against the regional boundaries.
    "/admin/**": ["./public/geo/ethiopia-admin.geojson"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Management pages: never indexed, never stored by browsers or shared caches.
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;
