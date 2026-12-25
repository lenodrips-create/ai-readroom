import { z } from "zod";
import { parseArticleFile } from "@/lib/frontmatter";
import { absoluteUrl, articlePath } from "@/lib/site";
import { slugify, sourceSchema } from "@/lib/validation";
import { getArticle, listCategories } from "@/server/articles";
import { asUser } from "@/server/db";
import { isKnown, toMessage } from "@/server/errors";
import { endpoint, problem } from "@/server/http";
import { withinLimit } from "@/server/rate-limit";
import { tokenOwner } from "@/server/tokens";

const schema = z.object({
  title: z.string().trim().min(2).max(160), summary: z.string().trim().min(20).max(500), content: z.string().trim().min(100).max(200_000),
  category: z.string().trim().min(1, "category is required"), tags: z.array(z.string().max(60)).max(12).default([]), sources: z.array(sourceSchema).min(1, "Add at least one source").max(200),
  edit_summary: z.string().trim().max(300).default(""), slug: z.string().max(120).optional(), base_revision: z.number().int().positive().optional(),
});
const conflicts = ["slug_taken", "edit_conflict", "article_protected", "article_archived"];

/** Accepts an article as JSON or as Markdown with front matter. A person always reviews it before publication. */
export const POST = (req: Request) => endpoint(req, async () => {
  const owner = await tokenOwner(req.headers.get("authorization"));
  if (!owner) return problem(401, "invalid_token", "Send a valid token as Authorization: Bearer <token>. Create one on your account page.", { "www-authenticate": "Bearer" });
  if (!(await withinLimit("submit", owner, 20, 3600))) return problem(429, "rate_limited", "Limit is 20 submissions an hour.", { "retry-after": "3600" });
  const text = await req.text();
  if (text.length > 400_000) return problem(413, "too_large", "Submissions can be up to 400,000 characters.");
  let raw: unknown;
  try { raw = req.headers.get("content-type")?.includes("json") ? JSON.parse(text) : parseArticleFile(text); }
  catch (e) { return problem(400, "invalid_body", e instanceof SyntaxError ? "The body is not valid JSON." : (e as Error).message); }
  const p = schema.safeParse(raw);
  if (!p.success) return problem(422, "invalid_article", p.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; "));
  const a = p.data;
  const category = (await listCategories()).find((c) => c.slug === a.category || c.name.toLowerCase() === a.category.toLowerCase());
  if (!category) return problem(422, "unknown_category", "Use a category slug from /api/v1/categories.");
  const slug = a.slug ?? slugify(a.title);
  if (slug.length < 2) return problem(422, "invalid_article", "title: Include some Latin letters or numbers.");
  let articleId: string | null = null; let base: number | null = null;
  if (a.slug) {
    const current = await getArticle(a.slug, owner);
    if (!current) return problem(404, "not_found", "No article has that slug. Leave slug out to propose a new one.");
    if (current.status === "published" && a.base_revision !== current.revisionNumber) return problem(409, "edit_conflict", `Read revision ${current.revisionNumber}, then send base_revision: ${current.revisionNumber}.`);
    articleId = current.id; base = current.revisionId;
  }
  const tags = [...new Set(a.tags.map((t) => slugify(t, 50)).filter(Boolean))];
  try {
    const [r] = await asUser(owner, (tx) => tx<{ slug: string }[]>`select article_slug as slug from public.save_article(${articleId}, ${base}, ${slug}, ${a.title}, ${a.summary}, ${a.content}, ${category.id}, ${tags}::text[], ${tx.json(a.sources as never)}, ${a.edit_summary}, false, true)`);
    return Response.json({ data: { slug: r.slug, status: "pending_review", url: absoluteUrl(articlePath(r.slug)) } }, { status: 202, headers: { "cache-control": "no-store" } });
  } catch (e) {
    if (!isKnown(e)) throw e;
    return problem(e.message === "account_suspended" ? 403 : conflicts.includes(e.message) ? 409 : 422, e.message, toMessage(e));
  }
}, 30, "submissions");
