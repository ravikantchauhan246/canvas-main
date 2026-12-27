import type { MetadataRoute } from "next";
import { getBlogPosts } from "@/data/blog";
import { sitemapEntries } from "@/lib/seo";

// Scheduled articles can become public without a new build or admin action.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapEntries(await getBlogPosts());
}
