import { z } from "zod";
import { rpc } from "@/data/client";
import { forget, go } from "@/data/store";
import { actionViewer } from "@/data/viewer";
import { articlePath } from "@/lib/site";
import { articleSchema, reportSchema, slugify } from "@/lib/validation";
import { failed, type FormState, invalid, text } from "./result";

export async function saveArticle(_: FormState, form: FormData): Promise<FormState> {
  try {
    await actionViewer();
    const parsed = articleSchema.safeParse(Object.fromEntries(["title", "summary", "content", "categoryId", "tags", "sources", "editSummary"].map((k) => [k, text(form, k)])));
    if (!parsed.success) return invalid(parsed.error);
    const a = parsed.data;
    const slug = slugify(a.title);
    if (slug.length < 2) return { ok: false, message: "Fix the highlighted fields, then try again.", errors: { title: "Include some letters or numbers from the Latin alphabet, so the article gets a web address" } };
    const [saved] = await rpc<{ article_slug: string; result: string }[]>("save_article", {
      p_article: text(form, "articleId") || null, p_base_revision: Number(text(form, "baseRevisionId")) || null, p_slug: slug, p_title: a.title, p_summary: a.summary,
      p_content: a.content, p_category: a.categoryId, p_tags: a.tags, p_sources: a.sources, p_edit_summary: a.editSummary, p_as_draft: text(form, "intent") === "draft",
    });
    forget();
    go(saved.result === "approved" ? articlePath(saved.article_slug) : `/account?saved=${saved.result}`);
    return null;
  } catch (e) { return failed(e); }
}

export async function rateArticle(articleId: string, score: number): Promise<FormState> {
  try {
    await actionViewer();
    await rpc("rate_article", { p_article: articleId, p_score: score });
    return { ok: true, message: "Rating saved." };
  } catch (e) { return failed(e); }
}

export async function submitReport(_: FormState, form: FormData): Promise<FormState> {
  try {
    await actionViewer();
    const parsed = reportSchema.safeParse(Object.fromEntries(["reason", "quote", "details", "evidenceUrl"].map((k) => [k, text(form, k)])));
    if (!parsed.success) return invalid(parsed.error);
    const r = parsed.data;
    await rpc("submit_report", { p_article: z.uuid().parse(text(form, "articleId")), p_reason: r.reason, p_quote: r.quote, p_details: r.details, p_evidence: r.evidenceUrl });
    return { ok: true, message: "Report sent. A moderator will review it, and you can follow it from your account page." };
  } catch (e) { return failed(e); }
}
