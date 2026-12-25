import { metadata } from "@/lib/export";
import { searchParamsSchema } from "@/lib/validation";
import { endpoint, parseQuery, preflight, problem, sendJson } from "@/server/http";
import { search, SemanticUnavailable } from "@/server/search";

export const OPTIONS = preflight;
export const GET = (req: Request) => endpoint(req, async () => {
  const p = parseQuery(req, searchParamsSchema);
  if (p.error) return p.error;
  const { q, ...o } = p.data;
  try {
    const r = await search(q, o);
    return sendJson(req, { query: q, mode: r.mode, data: r.hits.map((h) => ({ ...metadata(h), score: h.score, excerpt: h.excerpt.replace(/[⟦⟧]/g, "") })),
      pagination: { total: r.total, limit: o.limit, offset: o.offset, next_offset: o.offset + r.hits.length < r.total ? o.offset + r.hits.length : null } });
  } catch (e) {
    if (e instanceof SemanticUnavailable) return problem(503, "semantic_unavailable", "Semantic search is not available right now. Use mode=keyword.");
    throw e;
  }
}, 60, "search");
