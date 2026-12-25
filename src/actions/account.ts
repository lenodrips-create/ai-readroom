import { z } from "zod";
import { getProfile } from "@/data/articles";
import { configured, rpc, supabase } from "@/data/client";
import { go, refresh } from "@/data/store";
import { actionViewer } from "@/data/viewer";
import { absoluteUrl, href } from "@/lib/site";
import { passwordSchema, profileSchema, safeNext, signUpSchema } from "@/lib/validation";
import { failed, type FormState, invalid, text } from "./result";

const unavailable: FormState = { ok: false, message: "Accounts are not set up on this site yet." };
const tooMany: FormState = { ok: false, message: "Too many requests. Wait a few minutes, then try again." };
const limited = (error: { status?: number }) => error.status === 429;

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!configured) return unavailable;
  try {
    const { error } = await supabase().auth.signInWithPassword({ email: text(form, "email").trim(), password: text(form, "password") });
    if (error && limited(error)) return tooMany;
    if (error) return { ok: false, message: error.code === "email_not_confirmed" ? "Confirm your email address first. Check your inbox for the link." : "That email and password don't match an account." };
  } catch (e) { return failed(e); }
  refresh();
  go(safeNext(text(form, "next")));
  return null;
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!configured) return unavailable;
  const p = signUpSchema.safeParse({ username: text(form, "username"), email: text(form, "email").trim(), password: text(form, "password") });
  if (!p.success) return invalid(p.error);
  const next = safeNext(text(form, "next"));
  try {
    if (await getProfile(p.data.username)) return { ok: false, message: "Fix the highlighted fields, then try again.", errors: { username: "That username is taken" } };
    const { data, error } = await supabase().auth.signUp({ email: p.data.email, password: p.data.password,
      options: { data: { username: p.data.username }, emailRedirectTo: absoluteUrl(`/auth/confirm?next=${encodeURIComponent(next)}`) } });
    if (error) {
      if (limited(error)) return tooMany;
      if (error.code === "weak_password") return { ok: false, message: "Choose a stronger password.", errors: { password: "This password is too easy to guess" } };
      console.error("[readroom] sign-up failed", error.code);
      return { ok: false, message: "We couldn't create that account. If you already have one, sign in instead." };
    }
    if (!data.session) return { ok: true, message: "Check your email for a link to finish creating your account." };
  } catch (e) { return failed(e); }
  refresh();
  go(next);
  return null;
}

export async function signOut() {
  if (configured) await supabase().auth.signOut({ scope: "local" });
  // A full page load leaves nothing of the member's in memory.
  location.assign(href("/"));
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  if (!configured) return unavailable;
  const email = z.email().safeParse(text(form, "email").trim());
  if (!email.success) return { ok: false, errors: { email: "Enter a valid email address" } };
  try {
    const { error } = await supabase().auth.resetPasswordForEmail(email.data, { redirectTo: absoluteUrl("/auth/confirm?next=/reset-password") });
    if (error && limited(error)) return tooMany;
    if (error) console.error("[readroom] reset email failed", error.code);
  } catch (e) { return failed(e); }
  // Same answer either way, so this form does not reveal who has an account.
  return { ok: true, message: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  if (!configured) return unavailable;
  const p = passwordSchema.safeParse(text(form, "password"));
  if (!p.success) return { ok: false, errors: { password: p.error.issues[0].message } };
  try {
    await actionViewer();
    const { error } = await supabase().auth.updateUser({ password: p.data });
    if (error) return { ok: false, message: error.code === "same_password" ? "Choose a password you haven't used here before." : "We couldn't change your password. Request a new reset link and try again." };
    return { ok: true, message: "Password changed." };
  } catch (e) { return failed(e); }
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const p = profileSchema.safeParse(Object.fromEntries(["username", "displayName", "bio", "website"].map((k) => [k, text(form, k)])));
  if (!p.success) return invalid(p.error);
  try {
    await actionViewer();
    await rpc("update_profile", { p_username: p.data.username, p_display_name: p.data.displayName, p_bio: p.data.bio, p_website: p.data.website });
    refresh();
    return { ok: true, message: "Profile saved." };
  } catch (e) { return failed(e); }
}

// A link's code works once, so opening the page twice (as React does in development) must not use it twice.
const used = new Map<string, Promise<boolean>>();
/** Finishes a link from a Supabase email, in either the `code` or the `token_hash` form. */
export function confirmLink(p: { code?: string; token_hash?: string; type?: string }): Promise<boolean> {
  const id = p.code ?? p.token_hash;
  if (!configured || !id) return Promise.resolve(false);
  if (!used.has(id)) used.set(id, (async () => {
    const auth = supabase().auth;
    const type = (["signup", "email", "recovery", "email_change", "invite", "magiclink"] as const).find((t) => t === p.type);
    const { error } = p.code ? await auth.exchangeCodeForSession(p.code) : type ? await auth.verifyOtp({ type, token_hash: id }) : { error: true };
    if (!error) refresh();
    return !error;
  })());
  return used.get(id)!;
}
