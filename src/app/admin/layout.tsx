import type { ReactNode } from "react";
import { AdminTabs } from "@/components/admin-tabs";
import { PageTitle } from "@/components/ui";
import { requireAdmin } from "@/server/viewer";

export const metadata = { title: "Administration", robots: { index: false } };
export default async function AdminLayout({ children }: { children: ReactNode }) {
  await requireAdmin("/admin");
  return <><PageTitle>Administration</PageTitle><AdminTabs />{children}</>;
}
