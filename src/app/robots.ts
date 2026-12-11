import type { MetadataRoute } from "next";

/** The public site is open to crawlers; management pages are not (they also send noindex). */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: "/admin" }] };
}
