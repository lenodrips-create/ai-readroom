import type { Metadata } from "next";
import { ActionForm, Submit, TextField } from "@/components/action-form";
import { AuthPage } from "@/components/auth-page";
import { updatePassword } from "@/server/actions/account";
import { requireViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Reset() {
  await requireViewer("/reset-password");
  return <AuthPage title="Choose a new password"><ActionForm action={updatePassword} hideOnSuccess className="space-y-5"><TextField name="password" label="New password" type="password" autoComplete="new-password" required minLength={10} maxLength={72} hint="At least 10 characters." /><Submit>Change password</Submit></ActionForm></AuthPage>;
}
