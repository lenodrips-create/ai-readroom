import { inlineText } from "@/lib/markdown";
import type { Article, ArticleCard, Category, Profile, Revision, RevisionListItem, SearchHit, Verification } from "@/lib/types";
import { rpc } from "./client";
import { inBrowser, remember } from "./store";

export interface Page<T> { items: T[]; total: number }
export type ArticlePage = Article & { related: { slug: string; title: string }[]; myRating: number | null };

export interface ListOptions {
  category?: string; tag?: string; verification?: Verification; featured?: boolean; revised?: boolean;
  letter?: string; sort?: "updated" | "title" | "published"; limit?: number; offset?: number;
}
export const listArticles = (o: ListOptions = {}) => rpc<Page<ArticleCard>>("web_articles", {
  p_category: o.category ?? null, p_tag: o.tag ?? null, p_verification: o.verification ?? null, p_featured: o.featured ?? false,
  p_revised: o.revised ?? false, p_letter: o.letter ?? null, p_sort: o.sort ?? "updated", p_limit: o.limit ?? 20, p_offset: o.offset ?? 0,
});

// A build writes several files from each article, so it reads each one once.
const built = new Map<string, Promise<ArticlePage | null>>();
/** Reads one article. The database decides whether this person may see a draft. */
export function getArticle(slug: string) {
  const load = () => rpc<ArticlePage | null>("web_article", { p_slug: slug });
  if (inBrowser || process.env.NODE_ENV !== "production") return load();
  if (!built.has(slug)) built.set(slug, load());
  return built.get(slug)!;
}
export const getRevision = (by: { slug: string; number: number } | { id: number }) =>
  rpc<Revision | null>("web_revision", "id" in by ? { p_id: by.id } : { p_slug: by.slug, p_number: by.number });
export const listRevisions = (o: { slug?: string; author?: string; status?: string; limit?: number; offset?: number }) =>
  rpc<Page<RevisionListItem>>("web_revisions", { p_slug: o.slug ?? null, p_author: o.author ?? null, p_status: o.status ?? null, p_limit: o.limit ?? 50, p_offset: o.offset ?? 0 });

export const listCategories = remember(() => rpc<Category[]>("web_categories"));
export const listTags = () => rpc<{ slug: string; count: number }[]>("web_tags");
export const getTotals = () => rpc<{ articles: number; revisions: number; verified: number }>("web_totals");
export const getProfile = (username: string) => rpc<Profile | null>("web_profile", { p_username: username });
export const listProfiles = (o: { q?: string; activeOnly?: boolean; limit: number; offset: number }) =>
  rpc<Page<Profile>>("web_profiles", { p_query: o.q ?? "", p_active_only: o.activeOnly ?? false, p_limit: o.limit, p_offset: o.offset });

export async function search(q: string, o: { category?: string; limit: number; offset: number }) {
  const page = await rpc<Page<SearchHit>>("web_search", { p_query: q, p_category: o.category ?? null, p_limit: o.limit, p_offset: o.offset });
  return { ...page, items: page.items.map((h) => ({ ...h, excerpt: cleanExcerpt(h.excerpt) })) };
}
const cleanExcerpt = (s: string) => {
  const t = inlineText(s.replace(/^#+\s*/gm, "").replace(/\s+/g, " "));
  return t.length > 320 ? `${t.slice(0, 317).trimEnd()}…` : t;
};
export const suggest = (q: string) => rpc<{ slug: string; title: string }[]>("web_suggest", { p_query: q });

/** Every published article's card, newest change first. Used when building files. */
export async function allCards() {
  const cards: ArticleCard[] = [];
  for (;;) {
    const { items, total } = await listArticles({ limit: 200, offset: cards.length });
    cards.push(...items);
    if (!items.length || cards.length >= total) return cards;
  }
}
