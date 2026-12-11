import type { MetadataRoute } from "next";
import { getDb } from "@/server/db";
import { getServerEnv } from "@/server/env";
import { listProjects } from "@/server/repositories/projects";
import { listTrees } from "@/server/repositories/trees";

// Built per request from the live records, never at build time.
export const dynamic = "force-dynamic";

/** Every public page, project and tree, with absolute URLs from APP_BASE_URL. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getServerEnv().appBaseUrl?.origin;
  if (!base) return [];
  const db = await getDb();
  const [projects, trees] = await Promise.all([listProjects(db), listTrees(db)]);
  const pages = ["", "/projects", "/map", "/trees", "/assistant", "/about"].map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  return [
    ...pages,
    ...projects.map((project) => ({
      url: `${base}/projects/${project.slug}`,
      lastModified: project.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...trees.map((tree) => ({
      url: `${base}/trees/${tree.publicId}`,
      lastModified: tree.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
