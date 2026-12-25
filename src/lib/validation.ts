import { z } from "zod";
import { reportReasons, reportStatuses, roles, verificationStatuses } from "./types";

export function slugify(text: string, max = 100) {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, max).replace(/-+$/, "");
}

/** Only same-site paths are allowed after sign-in, so a link cannot send people elsewhere. */
export function safeNext(next: unknown, fallback = "/") {
  if (typeof next !== "string" || !/^\/(?![/\\])/.test(next) || /[\u0000-\u001f\\]/.test(next)) return fallback;
  return next;
}

const httpUrl = z.string().trim().max(2000).refine((v) => {
  try { return ["http:", "https:"].includes(new URL(v).protocol); } catch { return false; }
}, "Enter a full web address starting with http:// or https://");
const blankable = (schema: z.ZodType<string>) => z.union([z.literal("").transform(() => undefined), schema]).optional();

export const sourceSchema = z.object({
  title: z.string().trim().min(1, "Give each source a title").max(500),
  url: blankable(httpUrl),
  authors: z.string().trim().max(500).optional(),
  publisher: z.string().trim().max(300).optional(),
  published: z.string().trim().max(60).optional(),
  doi: blankable(z.string().trim().regex(/^10\.\d{4,9}\/\S+$/, "A DOI looks like 10.1038/171737a0")),
});

export const articleSchema = z.object({
  title: z.string().trim().min(2, "Enter a title").max(160, "Use 160 characters or fewer"),
  summary: z.string().trim().max(500, "Use 500 characters or fewer"),
  content: z.string().max(200_000, "The article is too long"),
  categoryId: z.coerce.number().int().positive("Choose a category"),
  tags: z.string().max(1000)
    .transform((v) => [...new Set(v.split(",").map((t) => slugify(t, 50)).filter(Boolean))])
    .pipe(z.array(z.string()).max(12, "Use 12 tags or fewer")),
  sources: z.string().transform((v, ctx) => {
    try { return JSON.parse(v) as unknown; } catch { ctx.addIssue({ code: "custom", message: "The sources could not be read" }); return z.NEVER; }
  }).pipe(z.array(sourceSchema).max(200)),
  editSummary: z.string().trim().max(300, "Use 300 characters or fewer"),
});

export const reportSchema = z.object({
  reason: z.enum(reportReasons, "Choose a reason"),
  quote: z.string().trim().max(1000, "Use 1,000 characters or fewer"),
  details: z.string().trim().min(10, "Describe the problem in at least 10 characters").max(4000),
  evidenceUrl: z.union([z.literal(""), httpUrl]),
});
export const reportUpdateSchema = z.object({
  id: z.coerce.number().int().positive(), status: z.enum(reportStatuses), note: z.string().trim().max(2000),
});
export const verificationSchema = z.object({
  articleId: z.uuid(), revisionId: z.coerce.number().int().positive(),
  status: z.enum(verificationStatuses), note: z.string().trim().max(1000),
});
export const accessSchema = z.object({ userId: z.uuid(), role: z.enum(roles), suspended: z.boolean() });
export const usernameSchema = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]{2,29}$/, "Use 3 to 30 letters, numbers, hyphens or underscores");
export const passwordSchema = z.string().min(10, "Use at least 10 characters").max(72, "Use 72 characters or fewer");
export const signUpSchema = z.object({ username: usernameSchema, email: z.email("Enter a valid email address"), password: passwordSchema });
export const profileSchema = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(1, "Enter a display name").max(80),
  bio: z.string().trim().max(600, "Use 600 characters or fewer"),
  website: z.union([z.literal(""), httpUrl]),
});
export const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter a name").max(80),
  description: z.string().trim().max(500),
  position: z.coerce.number().int().min(0).max(100_000),
});

export const listParams = z.object({
  category: z.string().max(80).optional(),
  tag: z.string().max(50).optional(),
  verification: z.enum(verificationStatuses).optional(),
  updated_since: z.iso.datetime({ offset: true }).or(z.iso.date()).optional(),
  sort: z.enum(["updated", "title"]).default("updated"),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
});
export const searchModes = ["hybrid", "keyword", "semantic"] as const;
export const searchParamsSchema = z.object({
  q: z.string().trim().min(1, "q is required").max(300),
  mode: z.enum(searchModes).default("hybrid"),
  category: z.string().max(80).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  offset: z.coerce.number().int().min(0).max(1000).default(0),
});

export type FieldErrors = Record<string, string>;
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}
