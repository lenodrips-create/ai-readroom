import type { MetadataRoute } from "next";
import { absoluteUrl, articlePath } from "@/lib/site";
import { listCategories } from "@/server/articles";
import { asUser } from "@/server/db";

export const dynamic = "force-dynamic";
/** One sitemap may hold 50,000 addresses. Split this file with generateSitemaps before reaching that. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories] = await Promise.all([
    asUser(null, (tx) => tx<{ slug: string; updatedAt: Date }[]>`select slug, updated_at as "updatedAt" from public.articles where status = 'published' order by updated_at desc limit 49000`),
    listCategories(),
  ]);
  return [
    ...["", "/articles", "/categories", "/articles/a-z", "/tags", "/featured", "/recent", "/contributors", "/docs", "/docs/contributing", "/docs/markdown", "/docs/article-structure", "/docs/ai-agents", "/docs/project", "/datasets", "/donate"].map((p) => ({ url: absoluteUrl(p || "/") })),
    ...categories.map((c) => ({ url: absoluteUrl(`/categories/${c.slug}`) })),
    ...articles.map((a) => ({ url: absoluteUrl(articlePath(a.slug)), lastModified: a.updatedAt })),
  ];
}
