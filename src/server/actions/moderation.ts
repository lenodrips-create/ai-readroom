"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { accessSchema, categorySchema, reportUpdateSchema, slugify, verificationSchema } from "@/lib/validation";
import { asUser, type Tx } from "../db";
import { indexArticle, indexOutdated, semanticEnabled } from "../embeddings";
import { AppError } from "../errors";
import { actionViewer, isAdmin } from "../viewer";
import { failed, type FormState, invalid } from "./result";

const text = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };
const id = z.coerce.number().int().positive();

/** The database functions check the caller's role again, so a missed check here cannot grant access. */
async function run(message: string, fn: (tx: Tx) => Promise<unknown>): Promise<FormState> {
  try {
    const viewer = await actionViewer();
    await asUser(viewer.id, fn);
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (e) { return failed(e); }
}
const reindex = (articleId: string) => after(() => indexArticle(articleId).catch((e) => console.error("[readroom] indexing failed", e)));

export async function reviewRevision(_: FormState, form: FormData) {
  const approve = text(form, "decision") === "approve";
  const note = text(form, "note").trim().slice(0, 1000);
  if (!approve && note.length < 5) return { ok: false, message: "Tell the author why, so they can improve it.", errors: { note: "Add a reason" } };
  return run(approve ? "Approved and published." : "Returned to the author.", async (tx) => {
    const [r] = await tx<{ id: string }[]>`select public.review_revision(${id.parse(text(form, "revisionId"))}, ${approve}, ${note}) as id`;
    if (approve) reindex(r.id);
  });
}
export async function restoreRevision(_: FormState, form: FormData) {
  return run("Restored as a new revision.", async (tx) => {
    await tx`select public.restore_revision(${id.parse(text(form, "revisionId"))})`;
    reindex(z.uuid().parse(text(form, "articleId")));
  });
}
export async function setVerification(_: FormState, form: FormData): Promise<FormState> {
  const p = verificationSchema.safeParse(Object.fromEntries(["articleId", "revisionId", "status", "note"].map((k) => [k, text(form, k)])));
  if (!p.success) return invalid(p.error);
  return run("Verification status saved.", (tx) => tx`select public.set_verification(${p.data.articleId}, ${p.data.revisionId}, ${p.data.status}, ${p.data.note})`);
}
export async function setArticleFlag(_: FormState, form: FormData) {
  const flag = z.enum(["featured", "protected", "archived"]).parse(text(form, "flag"));
  return run("Saved.", (tx) => tx`select public.set_article_flag(${z.uuid().parse(text(form, "articleId"))}, ${flag}, ${text(form, "value") === "true"})`);
}
export async function updateReport(_: FormState, form: FormData): Promise<FormState> {
  const p = reportUpdateSchema.safeParse({ id: text(form, "reportId"), status: text(form, "status"), note: text(form, "note") });
  if (!p.success) return invalid(p.error);
  return run("Report updated.", (tx) => tx`select public.update_report(${p.data.id}, ${p.data.status}, ${p.data.note})`);
}
export async function setUserAccess(_: FormState, form: FormData): Promise<FormState> {
  const p = accessSchema.safeParse({ userId: text(form, "userId"), role: text(form, "role"), suspended: text(form, "suspended") === "true" });
  if (!p.success) return invalid(p.error);
  return run("Access updated.", (tx) => tx`select public.set_user_access(${p.data.userId}, ${p.data.role}, ${p.data.suspended})`);
}
export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  const p = categorySchema.safeParse({ name: text(form, "name"), description: text(form, "description"), position: text(form, "position") });
  if (!p.success) return invalid(p.error);
  const existing = text(form, "categoryId");
  // Renaming keeps the address, so existing links to the category continue to work.
  return run("Category saved.", (tx) => tx`select public.save_category(${existing ? id.parse(existing) : null}, ${text(form, "slug") || slugify(p.data.name, 80)}, ${p.data.name}, ${p.data.description}, ${p.data.position})`);
}
export async function deleteCategory(_: FormState, form: FormData) {
  return run("Category deleted.", (tx) => tx`select public.delete_category(${id.parse(text(form, "categoryId"))})`);
}
export async function rebuildIndex(): Promise<FormState> {
  try {
    if (!isAdmin(await actionViewer())) throw new AppError("forbidden");
    if (!semanticEnabled) return { ok: false, message: "Set EMBEDDINGS_URL and EMBEDDINGS_SECRET first." };
    const n = await indexOutdated(20);
    revalidatePath("/admin");
    return { ok: true, message: n ? `Indexed ${n} ${n === 1 ? "article" : "articles"}.` : "Everything is already indexed." };
  } catch (e) { return failed(e); }
}
