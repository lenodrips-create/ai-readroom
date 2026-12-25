import Link from "next/link";
import { formatNumber } from "@/lib/format";
import { adminCounts } from "@/data/moderation";
import { adminView } from "./frame";

export default adminView("/admin", async () => {
  const c = await adminCounts();
  const groups: [string, [string, number, string][]][] = [
    ["Needs attention", [["Submissions to review", c.pendingRevisions, "/admin/review"], ["Open reports", c.openReports, "/admin/review?view=reports"], ["Disputed articles", c.disputed, "/articles?status=disputed"], ["Changed since last check", c.needsReview, "/articles?status=needs_review"], ["Articles without sources", c.unsourced, "/admin/articles"]]],
    ["Encyclopedia", [["Published articles", c.published, "/admin/articles?status=published"], ["Verified articles", c.verified, "/articles?status=verified"], ["Drafts", c.drafts, "/admin/articles?status=draft"], ["Members", c.members, "/admin/members"], ["Suspended members", c.suspended, "/admin/members"]]],
  ];
  return <div className="grid gap-10 md:grid-cols-2">
    {groups.map(([title, rows]) => <section key={title}><h2 className="mb-2 text-[1.3rem]">{title}</h2>
      <table className="table"><tbody>{rows.map(([label, n, href]) => <tr key={label}><td><Link href={href}>{label}</Link></td><td className="text-right font-semibold text-ink tabular-nums">{formatNumber(n)}</td></tr>)}</tbody></table></section>)}
  </div>;
});
