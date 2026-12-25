import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Submit, TextField } from "@/components/action-form";
import { AuthPage } from "@/components/auth-page";
import { safeNext } from "@/lib/validation";
import { signUp } from "@/server/actions/account";

export const metadata: Metadata = { title: "Create an account" };
export default async function SignUp({ searchParams }: PageProps<"/signup">) {
  const next = safeNext((await searchParams).next);
  return <AuthPage title="Create an account" intro={<>Accounts let you write, edit, rate and report articles. Already have one? <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link>.</>}>
    <ActionForm action={signUp} hideOnSuccess className="space-y-5">
      <input type="hidden" name="next" value={next} />
      <TextField name="username" label="Username" autoComplete="username" required minLength={3} maxLength={30} hint="Public. Shown beside your edits." />
      <TextField name="email" label="Email" type="email" autoComplete="email" required hint="Never shown to other people." />
      <TextField name="password" label="Password" type="password" autoComplete="new-password" required minLength={10} maxLength={72} hint="At least 10 characters." />
      <Submit>Create account</Submit>
      <p className="hint">See what we store in the <Link href="/privacy">privacy notice</Link>.</p>
    </ActionForm>
  </AuthPage>;
}
