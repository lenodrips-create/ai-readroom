import { articleMarkdown } from "@/lib/export";
import { absoluteUrl, articlePath } from "@/lib/site";
import { getArticle } from "@/server/articles";
import { endpoint, preflight, problem, send } from "@/server/http";

export const OPTIONS = preflight;
/** Serves /wiki/{slug}.md, through a rewrite in next.config.ts. */
export const GET = (req: Request, ctx: RouteContext<"/api/raw/[slug]">) => endpoint(req, async () => {
  const a = await getArticle((await ctx.params).slug);
  if (!a || a.status !== "published") return problem(404, "not_found", "No published article has that slug.");
  return send(req, articleMarkdown(a), "text/markdown; charset=utf-8", { link: `<${absoluteUrl(articlePath(a.slug))}>; rel="canonical"` });
});
