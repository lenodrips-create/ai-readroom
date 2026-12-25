import "server-only";
import { cache } from "react";
import { forbidden, notFound, redirect } from "next/navigation";
import type { Role } from "@/lib/types";
import { asUser } from "./db";
import { AppError } from "./errors";
import { accountsEnabled, supabase } from "./supabase";

export interface Viewer { id: string; email: string; username: string; displayName: string; role: Role; suspended: boolean }

/** The signed-in user, checked with Supabase on each request, or null. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!accountsEnabled) return null;
  const { data } = await (await supabase()).auth.getUser();
  if (!data.user) return null;
  const { id, email = "" } = data.user;
  const [p] = await asUser(id, (tx) => tx<Omit<Viewer, "id" | "email">[]>`
    select username, display_name as "displayName", role, suspended_at is not null as suspended from public.profiles where id = ${id}`);
  return p ? { id, email, ...p } : null;
});
export const canModerate = (v: Viewer | null) => Boolean(v && !v.suspended && (v.role === "moderator" || v.role === "admin"));
export const isAdmin = (v: Viewer | null) => Boolean(v && !v.suspended && v.role === "admin");

export async function requireViewer(next: string) {
  const v = await getViewer();
  if (!v) redirect(`/login?next=${encodeURIComponent(next)}`);
  return v;
}
export async function requireModerator(next: string) {
  const v = await requireViewer(next);
  if (!canModerate(v)) forbidden();
  return v;
}
/** Members who are not administrators get the ordinary "not found" page. */
export async function requireAdmin(next: string) {
  const v = await getViewer();
  if (!v) redirect(`/admin-sign-in?next=${encodeURIComponent(next)}`);
  if (!isAdmin(v)) notFound();
  return v;
}
export async function actionViewer() {
  const v = await getViewer();
  if (!v) throw new AppError("not_authenticated");
  return v;
}
