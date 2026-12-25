import { z } from "zod";
import { absoluteUrl, articlePath } from "@/lib/site";
import { listRevisions } from "@/server/articles";
import { endpoint, parseQuery, preflight, problem, sendJson } from "@/server/http";

const schema = z.object({ limit: z.coerce.number().int().min(1).max(100).default(20), offset: z.coerce.number().int().min(0).default(0) });
export const OPTIONS = preflight;
export const GET = (req: Request, ctx: RouteContext<"/api/v1/articles/[slug]/revisions">) => endpoint(req, async () => {
  const { slug } = await ctx.params;
  const q = parseQuery(req, schema);
  if (q.error) return q.error;
  const { items, total } = await listRevisions(null, { slug, status: "approved", ...q.data });
  if (!total) return problem(404, "not_found", "No published article has that slug.");
  return sendJson(req, {
    data: items.map((r) => ({ revision: r.number, title: r.title, edit_summary: r.editSummary, author: r.authorUsername, characters: r.size,
      created_at: r.createdAt.toISOString(), url: absoluteUrl(`${articlePath(slug)}/revisions/${r.number}`) })),
    pagination: { total, ...q.data, next_offset: q.data.offset + items.length < total ? q.data.offset + items.length : null },
  });
});
