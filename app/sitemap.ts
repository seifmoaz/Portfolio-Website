import type { MetadataRoute } from "next";
import { getWorkProjects, slugify } from "@/lib/notion";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getWorkProjects();
  const categories = new Set(projects.map((p) => slugify(p.category)).filter(Boolean));
  return [
    "",
    "/work",
    "/photography",
    "/shop",
    ...Array.from(categories, (slug) => `/work/category/${slug}`),
    ...projects.map((p) => `/work/${p.slug}`),
  ].map((path) => ({ url: `${SITE_URL}${path}` }));
}
