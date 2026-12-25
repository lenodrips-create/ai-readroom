import { confirmLink } from "@/actions/account";
import { Redirect } from "@/data/viewer";
import { safeNext } from "@/lib/validation";
import type { ViewProps } from "./view";

/** Landing point for links in Supabase emails. */
export default async function Confirm({ search }: ViewProps): Promise<never> {
  if (!(await confirmLink(search))) throw new Redirect("/login?error=link");
  throw new Redirect(search.type === "recovery" ? "/reset-password" : safeNext(search.next));
}
