import { articleJson, metadata } from "@/lib/export";
import { getArticle, relatedArticles } from "@/server/articles";
import { endpoint, preflight, problem, sendJson } from "@/server/http";

export const OPTIONS = preflight;
export const GET = (req: Request, ctx: RouteContext<"/api/v1/articles/[slug]">) => endpoint(req, async () => {
  const a = await getArticle((await ctx.params).slug);
  if (!a || a.status !== "published") return problem(404, "not_found", "No published article has that slug.");
  const related = (await relatedArticles(a.id)).map((r) => { const m = metadata(r); return { slug: m.slug, title: m.title, url: m.links.json }; });
  return sendJson(req, { data: { ...articleJson(a), related } });
});
