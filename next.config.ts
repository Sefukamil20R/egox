import type { NextConfig } from "next";

// Baseline security headers for every route. A Content-Security-Policy is
// added in the hardening phase, once the map tile and font origins are final.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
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
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
