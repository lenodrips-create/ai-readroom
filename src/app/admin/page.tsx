import Link from "next/link";
import { ActionForm, Submit } from "@/components/action-form";
import { formatNumber, plural } from "@/lib/format";
import { countUnindexed, semanticEnabled } from "@/server/embeddings";
import { rebuildIndex } from "@/server/actions/moderation";
import { adminCounts } from "@/server/moderation";
import { requireAdmin } from "@/server/viewer";

export default async function Admin() {
  const viewer = await requireAdmin("/admin");
  const [c, unindexed] = await Promise.all([adminCounts(viewer.id), countUnindexed()]);
  const groups: [string, [string, number, string][]][] = [
    ["Needs attention", [["Submissions to review", c.pendingRevisions, "/admin/review"], ["Open reports", c.openReports, "/admin/review?view=reports"], ["Disputed articles", c.disputed, "/articles?status=disputed"], ["Changed since last check", c.needsReview, "/articles?status=needs_review"], ["Articles without sources", c.unsourced, "/admin/articles"]]],
    ["Encyclopedia", [["Published articles", c.published, "/admin/articles?status=published"], ["Verified articles", c.verified, "/articles?status=verified"], ["Drafts", c.drafts, "/admin/articles?status=draft"], ["Members", c.members, "/admin/members"], ["Suspended members", c.suspended, "/admin/members"]]],
  ];
  return <div className="grid gap-10 md:grid-cols-2">
    {groups.map(([title, rows]) => <section key={title}><h2 className="mb-2 text-[1.3rem]">{title}</h2>
      <table className="table"><tbody>{rows.map(([label, n, href]) => <tr key={label}><td><Link href={href}>{label}</Link></td><td className="text-right font-semibold text-ink tabular-nums">{formatNumber(n)}</td></tr>)}</tbody></table></section>)}
    <section><h2 className="mb-2 text-[1.3rem]">Semantic search</h2>
      {semanticEnabled ? <><p className="mb-4">{unindexed ? `${plural(unindexed, "article")} still to index. Each run handles up to 20.` : "Every article is indexed."}</p>{unindexed > 0 && <ActionForm action={rebuildIndex}><Submit className="btn btn-quiet">Index articles</Submit></ActionForm>}</>
        : <p className="notice">Not connected, so search uses keywords only. Deploy the <code>embed</code> function and set <code>EMBEDDINGS_URL</code> and <code>EMBEDDINGS_SECRET</code>.</p>}</section>
  </div>;
}
