import { z } from "zod";
import { rpc } from "@/data/client";
import { refresh } from "@/data/store";
import { actionViewer } from "@/data/viewer";
import { accessSchema, categorySchema, reportUpdateSchema, slugify, verificationSchema } from "@/lib/validation";
import { failed, type FormState, invalid, text } from "./result";

const id = z.coerce.number().int().positive();

/** Each database function checks the caller's role, so nothing here can grant access. */
async function run(message: string, name: string, args: () => Record<string, unknown>): Promise<FormState> {
  try {
    await actionViewer();
    await rpc(name, args());
    refresh();
    return { ok: true, message };
  } catch (e) { return failed(e); }
}

export async function reviewRevision(_: FormState, form: FormData): Promise<FormState> {
  const approve = text(form, "decision") === "approve";
  const note = text(form, "note").trim().slice(0, 1000);
  if (!approve && note.length < 5) return { ok: false, message: "Tell the author why, so they can improve it.", errors: { note: "Add a reason" } };
  return run(approve ? "Approved and published." : "Returned to the author.", "review_revision", () => ({ p_revision: id.parse(text(form, "revisionId")), p_approve: approve, p_note: note }));
}
export const restoreRevision = async (_: FormState, form: FormData) =>
  run("Restored as a new revision.", "restore_revision", () => ({ p_revision: id.parse(text(form, "revisionId")) }));
export async function setVerification(_: FormState, form: FormData): Promise<FormState> {
  const p = verificationSchema.safeParse(Object.fromEntries(["articleId", "revisionId", "status", "note"].map((k) => [k, text(form, k)])));
  if (!p.success) return invalid(p.error);
  return run("Verification status saved.", "set_verification", () => ({ p_article: p.data.articleId, p_revision: p.data.revisionId, p_status: p.data.status, p_note: p.data.note }));
}
export const setArticleFlag = async (_: FormState, form: FormData) =>
  run("Saved.", "set_article_flag", () => ({ p_article: z.uuid().parse(text(form, "articleId")), p_flag: z.enum(["featured", "protected", "archived"]).parse(text(form, "flag")), p_value: text(form, "value") === "true" }));
export async function updateReport(_: FormState, form: FormData): Promise<FormState> {
  const p = reportUpdateSchema.safeParse({ id: text(form, "reportId"), status: text(form, "status"), note: text(form, "note") });
  if (!p.success) return invalid(p.error);
  return run("Report updated.", "update_report", () => ({ p_report: p.data.id, p_status: p.data.status, p_note: p.data.note }));
}
export async function setUserAccess(_: FormState, form: FormData): Promise<FormState> {
  const p = accessSchema.safeParse({ userId: text(form, "userId"), role: text(form, "role"), suspended: text(form, "suspended") === "true" });
  if (!p.success) return invalid(p.error);
  return run("Access updated.", "set_user_access", () => ({ p_user: p.data.userId, p_role: p.data.role, p_suspended: p.data.suspended }));
}
export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  const p = categorySchema.safeParse({ name: text(form, "name"), description: text(form, "description"), position: text(form, "position") });
  if (!p.success) return invalid(p.error);
  const existing = text(form, "categoryId");
  // Renaming keeps the address, so existing links to the category continue to work.
  return run("Category saved.", "save_category", () => ({ p_id: existing ? id.parse(existing) : null, p_slug: text(form, "slug") || slugify(p.data.name, 80), p_name: p.data.name, p_description: p.data.description, p_position: p.data.position }));
}
export const deleteCategory = async (_: FormState, form: FormData) =>
  run("Category deleted.", "delete_category", () => ({ p_id: id.parse(text(form, "categoryId")) }));
