import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Submit, TextField } from "@/components/action-form";
import { AuthPage } from "@/components/auth-page";
import { safeNext } from "@/lib/validation";
import { signIn } from "@/server/actions/account";

export const metadata: Metadata = { title: "Sign in" };
export default async function Login({ searchParams }: PageProps<"/login">) {
  const p = await searchParams;
  const next = safeNext(p.next);
  return <AuthPage title="Sign in">
    {p.error === "link" && <p role="alert" className="notice mb-5">That link has expired or was already used. Sign in, or request a new one.</p>}
    <ActionForm action={signIn} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <TextField name="email" label="Email" type="email" autoComplete="email" required />
      <TextField name="password" label="Password" type="password" autoComplete="current-password" required />
      <div className="flex flex-wrap items-center gap-5"><Submit>Sign in</Submit><Link href="/forgot-password">Forgot your password?</Link></div>
    </ActionForm>
    <p className="mt-8 border-t border-line pt-5">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Sign up</Link></p>
  </AuthPage>;
}
