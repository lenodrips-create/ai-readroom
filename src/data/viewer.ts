import type { Profile, Role } from "@/lib/types";
import { configured, rpc, supabase } from "./client";
import { AppError } from "./errors";
import { inBrowser, remember } from "./store";

// These checks decide what to show. They protect nothing by themselves: the database checks every read and change.
export interface Viewer { id: string; email: string; username: string; displayName: string; role: Role; suspended: boolean }
export class Redirect extends Error { constructor(public to: string) { super(`redirect to ${to}`); } }
export class NotFound extends Error {}
export class Forbidden extends Error {}

/** The signed-in member, or null. */
export const getViewer = remember(async (): Promise<Viewer | null> => {
  if (!configured || !inBrowser) return null;
  const { data: { session } } = await supabase().auth.getSession();
  if (!session) return null;
  const p = await rpc<Profile | null>("web_profile");
  return p && { id: p.id, email: session.user.email ?? "", username: p.username, displayName: p.displayName, role: p.role, suspended: Boolean(p.suspendedAt) };
});
export const canModerate = (v: Viewer | null) => Boolean(v && !v.suspended && (v.role === "moderator" || v.role === "admin"));
export const isAdmin = (v: Viewer | null) => Boolean(v && !v.suspended && v.role === "admin");

export async function requireViewer(next: string) {
  const v = await getViewer();
  if (!v) throw new Redirect(`/login?next=${encodeURIComponent(next)}`);
  return v;
}
export async function requireModerator(next: string) {
  const v = await requireViewer(next);
  if (!canModerate(v)) throw new Forbidden();
  return v;
}
/** Members who are not administrators get the ordinary "not found" page. */
export async function requireAdmin(next: string) {
  const v = await getViewer();
  if (!v) throw new Redirect(`/admin-sign-in?next=${encodeURIComponent(next)}`);
  if (!isAdmin(v)) throw new NotFound();
  return v;
}
export async function actionViewer() {
  const v = await getViewer();
  if (!v) throw new AppError("not_authenticated");
  return v;
}
