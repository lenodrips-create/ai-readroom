import { absoluteUrl } from "@/lib/site";
import { listCategories } from "@/server/articles";
import { endpoint, preflight, sendJson } from "@/server/http";

export const OPTIONS = preflight;
export const GET = (req: Request) => endpoint(req, async () => sendJson(req, {
  data: (await listCategories()).map((c) => ({ slug: c.slug, name: c.name, description: c.description, article_count: c.articleCount, url: absoluteUrl(`/categories/${c.slug}`) })),
}));
