import "server-only";
import { inlineText } from "@/lib/markdown";
import { fuseRanks } from "@/lib/rank";
import type { ArticleCard, SearchHit } from "@/lib/types";
import type { searchModes } from "@/lib/validation";
import { cardColumns, cardJoins } from "./articles";
import { asUser } from "./db";
import { embed, semanticEnabled, vectorLiteral } from "./embeddings";

export type SearchMode = (typeof searchModes)[number];
export interface SearchResult { mode: SearchMode; hits: SearchHit[]; total: number }
interface Raw { id: string; score: number; excerpt: string }
const POOL = 100;

/**
 * Hybrid mode merges keyword and meaning-based results. If the embedding service is missing or down it
 * returns keyword results and reports `mode: "keyword"`, so callers always know what they received.
 */
export async function search(q: string, o: { mode: SearchMode; category?: string; limit: number; offset: number }): Promise<SearchResult> {
  let mode = o.mode;
  let vector: number[] | null = null;
  if (mode !== "keyword") {
    try { if (semanticEnabled) [vector] = await embed([q]); }
    catch (e) { console.error("[readroom] embedding failed", e); }
    if (!vector) { if (mode === "semantic") throw new SemanticUnavailable(); mode = "keyword"; }
  }
  const category = o.category ?? null;
  return asUser(null, async (tx) => {
    let page: Raw[]; let total: number;
    const fused = mode === "hybrid";
    const keyword = mode === "semantic" ? [] : await tx<(Raw & { total: number })[]>`
      select article_id as id, score, excerpt, total from public.search_keyword(${q}, ${category}, ${fused ? POOL : o.limit}, ${fused ? 0 : o.offset})`;
    if (mode === "keyword") { page = [...keyword]; total = keyword[0]?.total ?? 0; }
    else {
      const near = await tx<Raw[]>`select article_id as id, similarity as score, passage as excerpt
        from public.search_semantic(${vectorLiteral(vector!)}::extensions.vector, ${category}, ${POOL}) where similarity >= 0.75`;
      const all = mode === "semantic" ? [...near] : fuseRanks([...keyword], [...near]);
      total = all.length; page = all.slice(o.offset, o.offset + o.limit);
    }
    if (!page.length) return { mode, hits: [], total };
    const cards = await tx<ArticleCard[]>`select ${cardColumns(tx)} from public.articles a ${cardJoins(tx)} where a.id in ${tx(page.map((p) => p.id))}`;
    const byId = new Map(cards.map((c) => [c.id, c]));
    return { mode, total, hits: page.flatMap((p) => {
      const c = byId.get(p.id);
      return c ? [{ ...c, score: p.score, excerpt: cleanExcerpt(p.excerpt) }] : [];
    }) };
  });
}
export class SemanticUnavailable extends Error {}
const cleanExcerpt = (s: string) => {
  const t = inlineText(s.replace(/^#+\s*/gm, "").replace(/\s+/g, " "));
  return t.length > 320 ? `${t.slice(0, 317).trimEnd()}…` : t;
};

export const suggest = (q: string) => asUser(null, async (tx) => [...await tx<{ slug: string; title: string }[]>`
  select slug, title from public.articles where status = 'published'
    and (title ilike ${`%${q.replace(/[\\%_]/g, "\\$&")}%`} or extensions.similarity(title, ${q}) > 0.3)
  order by title ilike ${`${q.replace(/[\\%_]/g, "\\$&")}%`} desc, extensions.similarity(title, ${q}) desc, title limit 8`]);
