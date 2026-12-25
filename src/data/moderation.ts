import type { ArticleCard, Report } from "@/lib/types";
import type { Page } from "./articles";
import { rpc } from "./client";

// The database returns only what the signed-in person's role allows.
export const listReports = (view: "open" | "closed" | "mine", o: { limit?: number; offset?: number } = {}) =>
  rpc<Page<Report>>("web_reports", { p_view: view, p_limit: o.limit ?? 20, p_offset: o.offset ?? 0 });
export const adminCounts = () => rpc<Record<"published" | "drafts" | "pendingRevisions" | "openReports" | "verified" | "needsReview" | "disputed" | "unsourced" | "members" | "suspended", number>>("web_admin_counts");
export const adminArticles = (o: { q?: string; status?: string; limit: number; offset: number }) =>
  rpc<Page<ArticleCard>>("web_admin_articles", { p_query: o.q ?? "", p_status: o.status ?? null, p_limit: o.limit, p_offset: o.offset });
export interface LogEntry { id: number; action: string; details: Record<string, unknown>; createdAt: Date; actor: string | null; target: string | null; articleSlug: string | null; articleTitle: string | null }
export const auditLog = (limit: number, offset: number) => rpc<Page<LogEntry>>("web_audit_log", { p_limit: limit, p_offset: offset });
export const myDrafts = () => rpc<ArticleCard[]>("web_drafts");
