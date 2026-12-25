import Link from "next/link";
import { Empty, pageNumber, Pagination } from "@/components/ui";
import { articlePath } from "@/lib/site";
import { auditLog } from "@/server/moderation";
import { requireAdmin } from "@/server/viewer";

const names: Record<string, string> = { "revision.approve": "Approved a submission", "revision.reject": "Returned a submission", "revision.restore": "Restored a revision", "article.verification": "Set verification", "article.featured": "Changed featuring", "article.protected": "Changed protection", "article.archived": "Changed archiving",
  "report.open": "Reopened a report", "report.reviewing": "Started reviewing a report", "report.resolved": "Resolved a report", "report.dismissed": "Dismissed a report", "user.access": "Changed a member’s access", "category.save": "Saved a subject", "category.delete": "Deleted a subject" };
const detail = (d: Record<string, unknown>) => Object.entries(d).filter(([, v]) => v !== "").map(([k, v]) => `${k}: ${v}`).join(", ");
const size = 50;
export default async function Log({ searchParams }: PageProps<"/admin/log">) {
  const viewer = await requireAdmin("/admin/log");
  const page = pageNumber((await searchParams).page);
  const { items, total } = await auditLog(viewer.id, size, (page - 1) * size);
  return <>
    {items.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th>When (UTC)</th><th>Who</th><th>Action</th><th>About</th><th>Details</th></tr></thead>
      <tbody>{items.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{l.createdAt.toISOString().slice(0, 16).replace("T", " ")}</td><td>{l.actor ?? "Deleted account"}</td><td>{names[l.action] ?? l.action}</td><td>{l.articleSlug ? <Link href={articlePath(l.articleSlug)}>{l.articleTitle}</Link> : l.target && <Link href={`/contributors/${l.target}`}>{l.target}</Link>}</td><td className="text-muted">{detail(l.details)}</td></tr>)}</tbody></table></div> : <Empty>No moderation activity yet.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/admin/log?page=${n}`} />
  </>;
}
