import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { absoluteUrl } from "@/lib/site";
import { safeNext } from "@/lib/validation";
import { accountsEnabled, supabase } from "@/server/supabase";

const types: EmailOtpType[] = ["signup", "email", "recovery", "email_change", "invite", "magiclink"];

/** Landing point for links in Supabase emails, in either the `code` or the `token_hash` form. */
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const code = p.get("code"); const token_hash = p.get("token_hash"); const type = p.get("type") as EmailOtpType;
  if (accountsEnabled && (code || token_hash)) {
    const auth = (await supabase()).auth;
    const { error } = code ? await auth.exchangeCodeForSession(code)
      : types.includes(type) ? await auth.verifyOtp({ type, token_hash: token_hash! }) : { error: true };
    if (!error) return NextResponse.redirect(absoluteUrl(type === "recovery" ? "/reset-password" : safeNext(p.get("next"))));
  }
  return NextResponse.redirect(absoluteUrl("/login?error=link"));
}
