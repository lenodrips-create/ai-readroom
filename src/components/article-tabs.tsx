import { articlePath } from "@/lib/site";
import { Tabs } from "./ui";

export function ArticleTabs({ slug, current }: { slug: string; current: "read" | "edit" | "history" | "report" }) {
  const base = articlePath(slug);
  return <div className="no-print"><Tabs items={[
    { label: "Read", href: base, current: current === "read" }, { label: "Edit", href: `${base}/edit`, current: current === "edit" },
    { label: "History", href: `${base}/history`, current: current === "history" }, { label: "Report a problem", href: `${base}/report`, current: current === "report" },
  ]} /></div>;
}
