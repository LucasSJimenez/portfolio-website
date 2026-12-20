import type { MetadataRoute } from "next";
import { getProjects } from "@/lib/api";
import { getSiteUrl } from "@/lib/site";

const STATIC_PATHS = ["/", "/projects", "/about", "/contact"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const entries: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({ url: `${base}${path}` }));

  const result = await getProjects();
  if (result.status === "ok") {
    for (const project of result.data) {
      entries.push({
        url: `${base}/projects/${encodeURIComponent(project.id)}`,
        lastModified: project.date,
      });
    }
  }
  return entries;
}
