import type { MetadataRoute } from "next";
import { allCards, listCategories } from "@/data/articles";
import { configured } from "@/data/client";
import { absoluteUrl, articlePath } from "@/lib/site";

export const dynamic = "force-static";
/** One sitemap may hold 50,000 addresses. Split this file with generateSitemaps before reaching that. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories] = configured ? await Promise.all([allCards(), listCategories()]) : [[], []];
  return [
    ...["/", "/articles", "/categories", "/articles/a-z", "/tags", "/featured", "/recent", "/contributors", "/docs", "/docs/contributing", "/docs/markdown", "/docs/article-structure", "/docs/ai-agents", "/docs/project", "/datasets", "/donate", "/privacy"].map((p) => ({ url: absoluteUrl(p) })),
    ...categories.map((c) => ({ url: absoluteUrl(`/categories/${c.slug}`) })),
    ...articles.map((a) => ({ url: absoluteUrl(articlePath(a.slug)), lastModified: a.updatedAt })),
  ];
}
