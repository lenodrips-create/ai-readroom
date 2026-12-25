import Link from "next/link";
import { ActionForm, Submit, TextField } from "@/components/action-form";
import { AuthPage } from "@/components/auth-page";
import { safeNext } from "@/lib/validation";
import { signIn } from "@/actions/account";
import type { ViewProps } from "./view";

export default async function Login({ search: p }: ViewProps) {
  const next = safeNext(p.next);
  return <AuthPage title="Sign in">
    {p.error === "link" && <p role="alert" className="notice mb-5">That link has expired, was already used, or was opened in a different browser. Try signing in.</p>}
    <ActionForm action={signIn} className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <TextField name="email" label="Email" type="email" autoComplete="email" required />
      <TextField name="password" label="Password" type="password" autoComplete="current-password" required />
      <div className="flex flex-wrap items-center gap-5"><Submit>Sign in</Submit><Link href="/forgot-password">Forgot your password?</Link></div>
    </ActionForm>
    <p className="mt-8 border-t border-line pt-5">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Sign up</Link></p>
  </AuthPage>;
}
