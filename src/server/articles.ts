import "server-only";
import { cache } from "react";
import type { Article, ArticleCard, Category, Profile, Revision, RevisionListItem, Source, Verification } from "@/lib/types";
import { asUser, type Tx } from "./db";

export const cardColumns = (tx: Tx) => tx`
  a.id, a.slug, a.title, a.summary, a.status, a.verification, a.verified_at as "verifiedAt", a.updated_at as "updatedAt",
  a.published_at as "publishedAt", a.featured_at as "featuredAt", a.is_protected as "isProtected", a.word_count as "wordCount",
  c.slug as "categorySlug", c.name as "categoryName", a.current_revision_id as "revisionId",
  (select r.revision_number from public.article_revisions r where r.id = a.current_revision_id) as "revisionNumber",
  coalesce((select array_agg(t.slug order by t.slug) from public.article_tags x join public.tags t on t.id = x.tag_id where x.article_id = a.id), '{}') as tags,
  rt.average as "ratingAverage", coalesce(rt.count, 0) as "ratingCount",
  (select count(*)::int from public.article_sources s where s.article_id = a.id) as "sourceCount"`;
export const cardJoins = (tx: Tx) => tx`
  left join public.categories c on c.id = a.category_id
  left join public.article_rating_totals rt on rt.article_id = a.id`;

export interface ListOptions {
  category?: string; tag?: string; verification?: Verification; updatedSince?: string;
  featured?: boolean; revised?: boolean; letter?: string; sort?: "updated" | "title" | "published"; limit?: number; offset?: number;
}
export function listArticles(o: ListOptions = {}): Promise<{ items: ArticleCard[]; total: number }> {
  return asUser(null, async (tx) => {
    const where = tx`a.status = 'published'
      ${o.category ? tx`and a.category_id = (select id from public.categories where slug = ${o.category})` : tx``}
      ${o.tag ? tx`and exists (select 1 from public.article_tags x join public.tags t on t.id = x.tag_id where x.article_id = a.id and t.slug = ${o.tag})` : tx``}
      ${o.verification ? tx`and a.verification = ${o.verification}` : tx``}
      ${o.updatedSince ? tx`and a.updated_at >= ${new Date(o.updatedSince)}` : tx``}
      ${o.featured ? tx`and a.featured_at is not null` : tx``}
      ${o.revised ? tx`and exists (select 1 from public.article_revisions r where r.id = a.current_revision_id and r.revision_number > 1)` : tx``}
      ${o.letter ? (o.letter === "0-9" ? tx`and a.title !~* '^[a-z]'` : tx`and lower(left(a.title, 1)) = ${o.letter}`) : tx``}`;
    const order = o.featured ? tx`a.featured_at desc` : o.sort === "title" ? tx`lower(a.title)` : o.sort === "published" ? tx`a.published_at desc` : tx`a.updated_at desc`;
    const items = await tx<ArticleCard[]>`select ${cardColumns(tx)} from public.articles a ${cardJoins(tx)}
      where ${where} order by ${order}, a.id limit ${o.limit ?? 20} offset ${o.offset ?? 0}`;
    const [{ total }] = await tx<{ total: number }[]>`select count(*)::int as total from public.articles a where ${where}`;
    return { items: [...items], total };
  });
}

/** Reads one article. Row-level security decides whether this person may see a draft. */
export const getArticle = cache((slug: string, userId: string | null = null): Promise<Article | null> =>
  asUser(userId, async (tx) => {
    const [a] = await tx<Omit<Article, "sources">[]>`select ${cardColumns(tx)}, a.content, a.category_id as "categoryId",
        a.verification_note as "verificationNote", vp.username as "verifiedBy", a.created_by as "createdBy"
      from public.articles a ${cardJoins(tx)} left join public.profiles vp on vp.id = a.verified_by where a.slug = ${slug}`;
    if (!a) return null;
    const sources = await tx<Source[]>`select title, url, authors, publisher, published, doi
      from public.article_sources where article_id = ${a.id} order by position`;
    return { ...a, sources: sources.map(cleanSource) };
  }));
const cleanSource = (s: Source): Source => Object.fromEntries(Object.entries(s).filter(([, v]) => v)) as unknown as Source;

export const relatedArticles = (id: string, limit = 5): Promise<ArticleCard[]> =>
  asUser(null, async (tx) => [...await tx<ArticleCard[]>`select ${cardColumns(tx)}
    from public.related_articles(${id}, ${limit}) r join public.articles a on a.id = r.article_id ${cardJoins(tx)} order by r.score desc, a.title`]);

const revisionColumns = (tx: Tx) => tx`r.id, r.article_id as "articleId", a.slug as "articleSlug", r.revision_number as number,
  r.base_revision_id as "baseId", r.title, r.category_id as "categoryId", r.tags, r.edit_summary as "editSummary", r.status, r.via_agent as "viaAgent",
  r.review_note as "reviewNote", r.created_at as "createdAt", p.username as "authorUsername", p.display_name as "authorName"`;
const revisionJoins = (tx: Tx) => tx`join public.articles a on a.id = r.article_id left join public.profiles p on p.id = r.author_id`;

export const getRevision = (userId: string | null, by: { slug: string; number: number } | { id: number }): Promise<Revision | null> =>
  asUser(userId, async (tx) => {
    const [r] = await tx<Revision[]>`select ${revisionColumns(tx)}, r.summary, r.content, r.sources
      from public.article_revisions r ${revisionJoins(tx)}
      where ${"id" in by ? tx`r.id = ${by.id}` : tx`a.slug = ${by.slug} and r.revision_number = ${by.number}`}`;
    return r ?? null;
  });

export function listRevisions(userId: string | null, o: { slug?: string; author?: string; status?: string; limit?: number; offset?: number }): Promise<{ items: RevisionListItem[]; total: number }> {
  return asUser(userId, async (tx) => {
    const where = tx`true ${o.slug ? tx`and a.slug = ${o.slug}` : tx``} ${o.author ? tx`and p.username = ${o.author}` : tx``}
      ${o.status ? tx`and r.status = ${o.status}` : tx``}`;
    const items = await tx<RevisionListItem[]>`select ${revisionColumns(tx)}, char_length(r.content) as size, a.title as "articleTitle"
      from public.article_revisions r ${revisionJoins(tx)} where ${where}
      order by ${o.status === "pending" ? tx`r.created_at asc` : tx`r.id desc`} limit ${o.limit ?? 50} offset ${o.offset ?? 0}`;
    const [{ total }] = await tx<{ total: number }[]>`select count(*)::int as total from public.article_revisions r ${revisionJoins(tx)} where ${where}`;
    return { items: [...items], total };
  });
}

export const listCategories = cache((): Promise<Category[]> => asUser(null, async (tx) => [...await tx<Category[]>`
  select c.id, c.slug, c.name, c.description, c.position,
    (select count(*)::int from public.articles a where a.category_id = c.id and a.status = 'published') as "articleCount"
  from public.categories c order by c.position, c.name`]));

export const listTags = (limit = 500) => asUser(null, async (tx) => [...await tx<{ slug: string; count: number }[]>`
  select t.slug, count(*)::int as count from public.tags t join public.article_tags x on x.tag_id = t.id
  join public.articles a on a.id = x.article_id and a.status = 'published'
  group by t.slug order by t.slug limit ${limit}`]);

export const getTotals = () => asUser(null, async (tx) => (await tx<{ articles: number; revisions: number; contributors: number; verified: number }[]>`
  select (select count(*)::int from public.articles where status = 'published') as articles,
    (select count(*)::int from public.articles where status = 'published' and verification = 'verified') as verified,
    (select count(*)::int from public.article_revisions where status = 'approved') as revisions,
    (select count(distinct author_id)::int from public.article_revisions where status = 'approved') as contributors`)[0]);

const profileColumns = (tx: Tx) => tx`p.id, p.username, p.display_name as "displayName", p.bio, p.website, p.role,
  p.suspended_at as "suspendedAt", p.created_at as "createdAt",
  (select count(*)::int from public.article_revisions r where r.author_id = p.id and r.status = 'approved') as edits`;
export const getProfile = cache((username: string): Promise<Profile | null> => asUser(null, async (tx) =>
  (await tx<Profile[]>`select ${profileColumns(tx)} from public.profiles p where p.username = ${username.toLowerCase()}`)[0] ?? null));
export const listProfiles = (o: { q?: string; activeOnly?: boolean; limit: number; offset: number }) => asUser(null, async (tx) => {
  const q = o.q ? `%${o.q.replace(/[\\%_]/g, "\\$&")}%` : null;
  const where = tx`true ${q ? tx`and (p.username ilike ${q} or p.display_name ilike ${q})` : tx``}
    ${o.activeOnly ? tx`and exists (select 1 from public.article_revisions r where r.author_id = p.id and r.status = 'approved')` : tx``}`;
  const items = await tx<Profile[]>`select ${profileColumns(tx)} from public.profiles p where ${where} order by edits desc, p.username limit ${o.limit} offset ${o.offset}`;
  const [{ total }] = await tx<{ total: number }[]>`select count(*)::int as total from public.profiles p where ${where}`;
  return { items: [...items], total };
});

export const randomSlug = () => asUser(null, async (tx) =>
  (await tx<{ slug: string }[]>`select slug from public.articles where status = 'published' order by random() limit 1`)[0]?.slug ?? null);
export const myRating = (userId: string, articleId: string) => asUser(userId, async (tx) =>
  (await tx<{ score: number }[]>`select score from public.article_ratings where article_id = ${articleId} and user_id = ${userId}`)[0]?.score ?? null);

/** Reads every published article in batches, so exports never hold the whole encyclopedia in memory. */
export async function* allArticles(batch = 100): AsyncGenerator<Article> {
  let after = "00000000-0000-0000-0000-000000000000";
  while (true) {
    const rows = await asUser(null, (tx) => tx<Article[]>`select ${cardColumns(tx)}, a.content, a.category_id as "categoryId",
        a.verification_note as "verificationNote", vp.username as "verifiedBy", null as "createdBy",
        coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('title', s.title, 'url', s.url, 'authors', nullif(s.authors, ''),
          'publisher', nullif(s.publisher, ''), 'published', nullif(s.published, ''), 'doi', s.doi)) order by s.position)
          from public.article_sources s where s.article_id = a.id), '[]') as sources
      from public.articles a ${cardJoins(tx)} left join public.profiles vp on vp.id = a.verified_by
      where a.status = 'published' and a.id > ${after} order by a.id limit ${batch}`);
    yield* rows;
    if (rows.length < batch) return;
    after = rows[rows.length - 1].id;
  }
}
