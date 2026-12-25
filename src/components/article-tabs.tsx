import { articlePath, editPath, historyPath, reportPath } from "@/lib/site";
import { Tabs } from "./ui";

export function ArticleTabs({ slug, current }: { slug: string; current: "read" | "edit" | "history" | "report" }) {
  return <div className="no-print"><Tabs items={[
    { label: "Read", href: articlePath(slug), current: current === "read" }, { label: "Edit", href: editPath(slug), current: current === "edit" },
    { label: "History", href: historyPath(slug), current: current === "history" }, { label: "Report a problem", href: reportPath(slug), current: current === "report" },
  ]} /></div>;
}
