"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { articlePath } from "@/lib/site";
import { articleSchema, reportSchema, slugify } from "@/lib/validation";
import { asUser } from "../db";
import { indexArticle } from "../embeddings";
import { AppError } from "../errors";
import { enforceLimit } from "../rate-limit";
import { actionViewer } from "../viewer";
import { failed, type FormState, invalid } from "./result";

const text = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };

export async function saveArticle(_: FormState, form: FormData): Promise<FormState> {
  let destination: string;
  try {
    const viewer = await actionViewer();
    const parsed = articleSchema.safeParse(Object.fromEntries(["title", "summary", "content", "categoryId", "tags", "sources", "editSummary"].map((k) => [k, text(form, k)])));
    if (!parsed.success) return invalid(parsed.error);
    const a = parsed.data;
    const slug = slugify(a.title);
    if (slug.length < 2) return { ok: false, message: "Fix the highlighted fields, then try again.", errors: { title: "Include some letters or numbers from the Latin alphabet, so the article gets a web address" } };
    const articleId = z.uuid().optional().parse(text(form, "articleId") || undefined) ?? null;
    const base = z.coerce.number().int().optional().parse(text(form, "baseRevisionId") || undefined) ?? null;
    const draft = text(form, "intent") === "draft";
    await enforceLimit("save", viewer.id, 40, 3600);
    const [saved] = await asUser(viewer.id, (tx) => tx<{ articleId: string; slug: string; result: string }[]>`
      select article_id as "articleId", article_slug as slug, result from public.save_article(${articleId}, ${base}, ${slug}, ${a.title}, ${a.summary},
        ${a.content}, ${a.categoryId}, ${a.tags}::text[], ${tx.json(a.sources as never)}, ${a.editSummary}, ${draft})`);
    if (saved.result === "approved") after(() => indexArticle(saved.articleId).catch((e) => console.error("[readroom] indexing failed", e)));
    revalidatePath("/", "layout");
    destination = saved.result === "approved" ? articlePath(saved.slug) : `/account?saved=${saved.result}`;
  } catch (e) { return failed(e); }
  redirect(destination);
}

export async function rateArticle(articleId: string, slug: string, score: number): Promise<FormState> {
  try {
    const viewer = await actionViewer();
    const input = z.object({ articleId: z.uuid(), score: z.number().int().min(1).max(5) }).safeParse({ articleId, score });
    if (!input.success) throw new AppError("invalid_score");
    await enforceLimit("rate", viewer.id, 60, 3600);
    await asUser(viewer.id, (tx) => tx`select public.rate_article(${articleId}, ${score})`);
    revalidatePath(articlePath(slug));
    return { ok: true, message: "Rating saved." };
  } catch (e) { return failed(e); }
}

export async function submitReport(_: FormState, form: FormData): Promise<FormState> {
  try {
    const viewer = await actionViewer();
    const parsed = reportSchema.safeParse(Object.fromEntries(["reason", "quote", "details", "evidenceUrl"].map((k) => [k, text(form, k)])));
    if (!parsed.success) return invalid(parsed.error);
    const r = parsed.data;
    const articleId = z.uuid().parse(text(form, "articleId"));
    await enforceLimit("report", viewer.id, 20, 3600);
    await asUser(viewer.id, (tx) => tx`select public.submit_report(${articleId}, ${r.reason}, ${r.quote}, ${r.details}, ${r.evidenceUrl})`);
    return { ok: true, message: "Report sent. A moderator will review it, and you can follow it from your account page." };
  } catch (e) { return failed(e); }
}
