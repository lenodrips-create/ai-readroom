import "server-only";
import type { ArticleCard, Report } from "@/lib/types";
import { cardColumns, cardJoins } from "./articles";
import { asUser } from "./db";

export const listReports = (userId: string, o: { open: boolean; mine?: boolean; limit?: number; offset?: number }) => asUser(userId, async (tx) => {
  const where = tx`${o.mine ? tx`r.reporter_id = ${userId}` : tx`r.status in ${tx(o.open ? ["open", "reviewing"] : ["resolved", "dismissed"])}`}`;
  const items = await tx<Report[]>`select r.id, a.slug as "articleSlug", a.title as "articleTitle", v.revision_number as "revisionNumber",
      r.reason, r.quote, r.details, r.evidence_url as "evidenceUrl", r.status, r.resolution_note as "resolutionNote",
      r.created_at as "createdAt", r.resolved_at as "resolvedAt", p.username as reporter, m.username as resolver
    from public.reports r join public.articles a on a.id = r.article_id left join public.article_revisions v on v.id = r.revision_id
    left join public.profiles p on p.id = r.reporter_id left join public.profiles m on m.id = r.resolved_by
    where ${where} order by ${o.open ? tx`r.created_at asc` : tx`r.created_at desc`} limit ${o.limit ?? 50} offset ${o.offset ?? 0}`;
  const [{ total }] = await tx<{ total: number }[]>`select count(*)::int as total from public.reports r join public.articles a on a.id = r.article_id where ${where}`;
  return { items: [...items], total };
});

export const adminCounts = (userId: string) => asUser(userId, async (tx) => (await tx<Record<
  "published" | "drafts" | "pendingRevisions" | "openReports" | "verified" | "needsReview" | "disputed" | "unsourced" | "members" | "suspended", number>[]>`
  select count(*) filter (where status = 'published')::int as published,
    count(*) filter (where status = 'draft')::int as drafts,
    count(*) filter (where status = 'published' and verification = 'verified')::int as verified,
    count(*) filter (where status = 'published' and verification = 'needs_review')::int as "needsReview",
    count(*) filter (where status = 'published' and verification = 'disputed')::int as disputed,
    count(*) filter (where status = 'published' and not exists (select 1 from public.article_sources s where s.article_id = a.id))::int as unsourced,
    (select count(*)::int from public.article_revisions where status = 'pending') as "pendingRevisions",
    (select count(*)::int from public.reports where status in ('open', 'reviewing')) as "openReports",
    (select count(*)::int from public.profiles) as members,
    (select count(*)::int from public.profiles where suspended_at is not null) as suspended
  from public.articles a`)[0]);

export const adminArticles = (userId: string, o: { q?: string; status?: string; limit: number; offset: number }) => asUser(userId, async (tx) => {
  const where = tx`true ${o.q ? tx`and a.title ilike ${`%${o.q.replace(/[\\%_]/g, "\\$&")}%`}` : tx``} ${o.status ? tx`and a.status = ${o.status}` : tx``}`;
  const items = await tx<ArticleCard[]>`select ${cardColumns(tx)} from public.articles a ${cardJoins(tx)} where ${where} order by a.updated_at desc, a.id limit ${o.limit} offset ${o.offset}`;
  const [{ total }] = await tx<{ total: number }[]>`select count(*)::int as total from public.articles a where ${where}`;
  return { items: [...items], total };
});

export interface LogEntry { id: number; action: string; details: Record<string, unknown>; createdAt: Date; actor: string | null; target: string | null; articleSlug: string | null; articleTitle: string | null }
export const auditLog = (userId: string, limit: number, offset: number) => asUser(userId, async (tx) => {
  const items = await tx<LogEntry[]>`select l.id, l.action, l.details, l.created_at as "createdAt", p.username as actor, t.username as target,
      a.slug as "articleSlug", a.title as "articleTitle"
    from public.audit_log l left join public.profiles p on p.id = l.actor_id left join public.profiles t on t.id = l.target_user_id
    left join public.articles a on a.id = l.article_id order by l.id desc limit ${limit} offset ${offset}`;
  const [{ total }] = await tx<{ total: number }[]>`select count(*)::int as total from public.audit_log`;
  return { items: [...items], total };
});
export const myDrafts = (userId: string) => asUser(userId, async (tx) => [...await tx<ArticleCard[]>`select ${cardColumns(tx)}
  from public.articles a ${cardJoins(tx)} where a.created_by = ${userId} and a.status in ('draft', 'pending') order by a.updated_at desc`]);
