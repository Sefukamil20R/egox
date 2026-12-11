import type { MetadataRoute } from "next";
import { getServerEnv } from "@/server/env";

/** The public site is open to crawlers; management pages are not (they also send noindex). */
export default function robots(): MetadataRoute.Robots {
  const base = getServerEnv().appBaseUrl?.origin;
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: "/admin" }],
    ...(base ? { sitemap: `${base}/sitemap.xml` } : {}),
  };
}
