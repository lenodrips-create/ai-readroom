import { metadata } from "@/lib/export";
import { listParams } from "@/lib/validation";
import { listArticles } from "@/server/articles";
import { endpoint, parseQuery, preflight, sendJson } from "@/server/http";

export const OPTIONS = preflight;
export const GET = (req: Request) => endpoint(req, async () => {
  const q = parseQuery(req, listParams);
  if (q.error) return q.error;
  const { updated_since, ...o } = q.data;
  const { items, total } = await listArticles({ ...o, updatedSince: updated_since });
  return sendJson(req, { data: items.map(metadata), pagination: { total, limit: o.limit, offset: o.offset, next_offset: o.offset + items.length < total ? o.offset + items.length : null } });
});
