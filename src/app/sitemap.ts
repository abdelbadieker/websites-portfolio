import type { MetadataRoute } from "next";
import { getPublishedSiteData } from "@/lib/data/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const { projects } = await getPublishedSiteData();
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    ...projects.map((p) => ({ url: `${base}/projects/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
