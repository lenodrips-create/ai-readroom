import { ActionForm, Submit, TextField } from "@/components/action-form";
import { AuthPage } from "@/components/auth-page";
import { safeNext } from "@/lib/validation";
import { signIn } from "@/actions/account";
import { getViewer, isAdmin, Redirect } from "@/data/viewer";
import type { ViewProps } from "./view";

// Not linked from anywhere. Signed-out visitors to /admin are sent here.
export default async function AdminSignIn({ search: p }: ViewProps) {
  if (isAdmin(await getViewer())) throw new Redirect("/admin");
  const next = safeNext(p.next);
  return <AuthPage title="Admin sign in">
    <ActionForm action={signIn} className="space-y-5">
      <input type="hidden" name="next" value={next === "/" ? "/admin" : next} />
      <TextField name="email" label="Email" type="email" autoComplete="username" required />
      <TextField name="password" label="Password" type="password" autoComplete="current-password" required />
      <Submit>Sign in</Submit>
    </ActionForm>
  </AuthPage>;
}
