"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { absoluteUrl } from "@/lib/site";
import { passwordSchema, profileSchema, safeNext, signUpSchema } from "@/lib/validation";
import { asSystem, asUser } from "../db";
import { enforceLimit } from "../rate-limit";
import { accountsEnabled, supabase } from "../supabase";
import { actionViewer } from "../viewer";
import { failed, type FormState, invalid } from "./result";

const text = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v : ""; };
const unavailable: FormState = { ok: false, message: "Accounts are not set up on this site yet." };

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled) return unavailable;
  try {
    await enforceLimit("signin", null, 20, 900);
    const { error } = await (await supabase()).auth.signInWithPassword({ email: text(form, "email").trim(), password: text(form, "password") });
    if (error) return { ok: false, message: error.code === "email_not_confirmed" ? "Confirm your email address first. Check your inbox for the link." : "That email and password don't match an account." };
  } catch (e) { return failed(e); }
  revalidatePath("/", "layout");
  redirect(safeNext(text(form, "next")));
}

/** Administrators sign in with a username. Every failure looks the same, so the form never confirms who is one. */
export async function adminSignIn(_: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled) return unavailable;
  try {
    await enforceLimit("admin-signin", null, 5, 900);
    const username = text(form, "username").trim().toLowerCase();
    const [admin] = await asSystem((tx) => tx<{ email: string }[]>`select u.email from auth.users u join public.profiles p on p.id = u.id
      where p.username = ${username} and p.role = 'admin' and p.suspended_at is null`);
    // Ask Supabase even when there is no such administrator, so both cases take about as long.
    const { error } = await (await supabase()).auth.signInWithPassword({ email: admin?.email ?? "nobody@example.invalid", password: text(form, "password") });
    if (error || !admin) return { ok: false, message: "That username and password don't match." };
  } catch (e) { return failed(e); }
  revalidatePath("/", "layout");
  redirect(safeNext(text(form, "next")));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled) return unavailable;
  const p = signUpSchema.safeParse({ username: text(form, "username"), email: text(form, "email").trim(), password: text(form, "password") });
  if (!p.success) return invalid(p.error);
  const next = safeNext(text(form, "next"));
  let signedIn = false;
  try {
    await enforceLimit("signup", null, 10, 3600);
    const taken = await asUser(null, (tx) => tx`select 1 from public.profiles where username = ${p.data.username}`);
    if (taken.length) return { ok: false, message: "Fix the highlighted fields, then try again.", errors: { username: "That username is taken" } };
    const { data, error } = await (await supabase()).auth.signUp({ email: p.data.email, password: p.data.password,
      options: { data: { username: p.data.username }, emailRedirectTo: absoluteUrl(`/auth/confirm?next=${encodeURIComponent(next)}`) } });
    if (error) {
      if (error.code === "weak_password") return { ok: false, message: "Choose a stronger password.", errors: { password: "This password is too easy to guess" } };
      console.error("[readroom] sign-up failed", error.code);
      return { ok: false, message: "We couldn't create that account. If you already have one, sign in instead." };
    }
    signedIn = Boolean(data.session);
  } catch (e) { return failed(e); }
  if (!signedIn) return { ok: true, message: "Check your email for a link to finish creating your account." };
  revalidatePath("/", "layout");
  redirect(next);
}

export async function signOut() {
  if (accountsEnabled) await (await supabase()).auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled) return unavailable;
  const email = z.email().safeParse(text(form, "email").trim());
  if (!email.success) return { ok: false, errors: { email: "Enter a valid email address" } };
  try {
    await enforceLimit("reset", null, 5, 3600);
    const { error } = await (await supabase()).auth.resetPasswordForEmail(email.data, { redirectTo: absoluteUrl("/auth/confirm?next=/reset-password") });
    if (error) console.error("[readroom] reset email failed", error.code);
  } catch (e) { return failed(e); }
  // Same answer either way, so this form does not reveal who has an account.
  return { ok: true, message: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  if (!accountsEnabled) return unavailable;
  const p = passwordSchema.safeParse(text(form, "password"));
  if (!p.success) return { ok: false, errors: { password: p.error.issues[0].message } };
  try {
    await actionViewer();
    const { error } = await (await supabase()).auth.updateUser({ password: p.data });
    if (error) return { ok: false, message: error.code === "same_password" ? "Choose a password you haven't used here before." : "We couldn't change your password. Request a new reset link and try again." };
    return { ok: true, message: "Password changed." };
  } catch (e) { return failed(e); }
}

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const p = profileSchema.safeParse(Object.fromEntries(["username", "displayName", "bio", "website"].map((k) => [k, text(form, k)])));
  if (!p.success) return invalid(p.error);
  try {
    const viewer = await actionViewer();
    await asUser(viewer.id, (tx) => tx`select public.update_profile(${p.data.username}, ${p.data.displayName}, ${p.data.bio}, ${p.data.website})`);
    revalidatePath("/", "layout");
    return { ok: true, message: "Profile saved." };
  } catch (e) { return failed(e); }
}
