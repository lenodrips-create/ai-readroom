import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Submit, TextField } from "@/components/action-form";
import { AuthPage } from "@/components/auth-page";
import { safeNext } from "@/lib/validation";
import { adminSignIn } from "@/server/actions/account";
import { getViewer, isAdmin } from "@/server/viewer";

// Not linked from anywhere. Signed-out visitors to /admin are sent here.
export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };
export default async function AdminSignIn({ searchParams }: PageProps<"/admin-sign-in">) {
  if (isAdmin(await getViewer())) redirect("/admin");
  const next = safeNext((await searchParams).next);
  return <AuthPage title="Admin sign in">
    <ActionForm action={adminSignIn} className="space-y-5">
      <input type="hidden" name="next" value={next === "/" ? "/admin" : next} />
      <TextField name="username" label="Username" autoComplete="username" required maxLength={30} />
      <TextField name="password" label="Password" type="password" autoComplete="current-password" required />
      <Submit>Sign in</Submit>
    </ActionForm>
  </AuthPage>;
}
