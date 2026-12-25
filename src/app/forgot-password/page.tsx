import type { Metadata } from "next";
import { ActionForm, Submit, TextField } from "@/components/action-form";
import { AuthPage } from "@/components/auth-page";
import { requestReset } from "@/server/actions/account";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };
export default function Forgot() {
  return <AuthPage title="Reset your password" intro="Enter your email address and we’ll send you a link."><ActionForm action={requestReset} hideOnSuccess className="space-y-5"><TextField name="email" label="Email" type="email" autoComplete="email" required /><Submit>Send reset link</Submit></ActionForm></AuthPage>;
}
