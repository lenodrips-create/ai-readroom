import type { ReactNode } from "react";
import { accountsEnabled } from "@/server/supabase";
import { PageTitle } from "./ui";

export function AuthPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return <div className="max-w-[30rem]"><PageTitle intro={intro}>{title}</PageTitle>{accountsEnabled ? children : <p className="notice">Accounts are not set up on this site yet. You can still read and search every article.</p>}</div>;
}
