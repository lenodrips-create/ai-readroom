"use client";
import { usePathname } from "next/navigation";
import { Tabs } from "./ui";

export function AdminTabs() {
  const path = usePathname().replace(/\/$/, "");
  return <Tabs items={[["Overview", "/admin"], ["Review", "/admin/review"], ["Articles", "/admin/articles"], ["Members", "/admin/members"], ["Subjects", "/admin/subjects"], ["Activity log", "/admin/log"]].map(([label, href]) => ({ label, href, current: path === href }))} />;
}
