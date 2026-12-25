export const roles = ["contributor", "editor", "moderator", "admin"] as const;
export type Role = (typeof roles)[number];
export const verificationStatuses = ["unverified", "needs_review", "verified", "disputed"] as const;
export type Verification = (typeof verificationStatuses)[number];
export type ArticleStatus = "draft" | "pending" | "published" | "archived";
export type RevisionStatus = "draft" | "pending" | "approved" | "rejected";
export const reportReasons = ["misinformation", "outdated", "missing_citation", "bias", "vandalism", "copyright", "other"] as const;
export type ReportReason = (typeof reportReasons)[number];
export const reportStatuses = ["open", "reviewing", "resolved", "dismissed"] as const;
export type ReportStatus = (typeof reportStatuses)[number];

export const verificationLabels: Record<Verification, string> = {
  unverified: "Unverified",
  needs_review: "Changed since last check",
  verified: "Verified",
  disputed: "Disputed",
};
export const verificationMeaning: Record<Verification, string> = {
  unverified: "No moderator has checked this article against its sources yet.",
  needs_review: "A moderator checked an earlier version. The text has changed since then.",
  verified: "A moderator checked this version against its sources.",
  disputed: "A moderator found a problem with this article. Treat its claims with caution.",
};
export const reasonLabels: Record<ReportReason, string> = {
  misinformation: "False or misleading claim",
  outdated: "Out of date",
  missing_citation: "Missing or broken source",
  bias: "One-sided wording",
  vandalism: "Vandalism or spam",
  copyright: "Copyright problem",
  other: "Something else",
};
export const roleLabels: Record<Role, string> = {
  contributor: "Contributor", editor: "Editor", moderator: "Moderator", admin: "Administrator",
};

export interface Source {
  title: string;
  url?: string;
  authors?: string;
  publisher?: string;
  published?: string;
  doi?: string;
}
export interface ArticleCard {
  id: string;
  slug: string;
  title: string;
  summary: string;
  status: ArticleStatus;
  verification: Verification;
  verifiedAt: Date | null;
  updatedAt: Date;
  publishedAt: Date | null;
  featuredAt: Date | null;
  isProtected: boolean;
  wordCount: number;
  categorySlug: string | null;
  categoryName: string | null;
  tags: string[];
  ratingAverage: number | null;
  ratingCount: number;
  sourceCount: number;
  revisionId: number | null;
  revisionNumber: number | null;
}
export interface Article extends ArticleCard {
  content: string;
  verificationNote: string;
  verifiedBy: string | null;
  createdBy: string | null;
  categoryId: number | null;
  sources: Source[];
}
export interface Revision {
  id: number;
  articleId: string;
  articleSlug: string;
  number: number;
  baseId: number | null;
  title: string;
  summary: string;
  content: string;
  categoryId: number | null;
  tags: string[];
  sources: Source[];
  editSummary: string;
  status: RevisionStatus;
  viaAgent: boolean;
  reviewNote: string;
  createdAt: Date;
  authorUsername: string | null;
  authorName: string | null;
}
export type RevisionListItem = Omit<Revision, "content" | "summary" | "sources"> & { size: number; articleTitle: string };
export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  position: number;
  articleCount: number;
}
export interface Profile {
  id: string;
  username: string;
  displayName: string;
  bio: string;
  website: string | null;
  role: Role;
  suspendedAt: Date | null;
  createdAt: Date;
  edits: number;
}
export interface SearchHit extends ArticleCard {
  excerpt: string;
  score: number;
}
export interface Report {
  id: number;
  articleSlug: string;
  articleTitle: string;
  revisionNumber: number | null;
  reason: ReportReason;
  quote: string;
  details: string;
  evidenceUrl: string | null;
  status: ReportStatus;
  resolutionNote: string;
  createdAt: Date;
  resolvedAt: Date | null;
  reporter: string | null;
  resolver: string | null;
}
