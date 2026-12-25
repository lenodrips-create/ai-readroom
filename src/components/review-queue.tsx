import Link from "next/link";
import { ActionForm, SelectField, Submit, TextArea } from "@/components/action-form";
import { RevisionDiff } from "@/components/diff-view";
import { Author } from "@/components/revision-list";
import { Ago, Empty, pageNumber, Pagination, Tabs } from "@/components/ui";
import { articlePath, editPath, revisionPath } from "@/lib/site";
import { reasonLabels, type RevisionListItem } from "@/lib/types";
import { getRevision, listCategories, listRevisions } from "@/data/articles";
import { reviewRevision, updateReport } from "@/actions/moderation";
import { listReports } from "@/data/moderation";
import type { ViewProps } from "@/views/view";

const size = 10;

async function submission(item: RevisionListItem) {
  const [to, from, categories] = await Promise.all([getRevision({ id: item.id }), item.baseId ? getRevision({ id: item.baseId }) : null, listCategories()]);
  if (!to) return null;
  return (
    <li key={item.id} className="border-b border-[#8c9095] py-6 first:pt-0">
      <h2 className="text-[1.3rem]"><Link href={revisionPath(item.articleSlug, item.number)}>{item.title}</Link></h2>
      <p className="mt-1 text-muted">{from?.status === "approved" ? "Edit" : "New article"} by <Author r={item} />, <Ago date={item.createdAt} />{item.editSummary && <>. Note: {item.editSummary}</>}</p>
      <details className="my-4 border border-line"><summary className="px-4 py-2.5 font-medium text-ink">See changes</summary><div className="border-t border-line p-4"><RevisionDiff from={from?.status === "approved" ? from : null} to={to} categories={categories} /></div></details>
      <ActionForm action={reviewRevision} className="max-w-[44rem] space-y-4">
        <input type="hidden" name="revisionId" value={item.id} />
        <TextArea name="note" label="Note to the author" rows={2} maxLength={1000} hint="Required when you return a submission." />
        <div className="flex flex-wrap gap-3"><Submit name="decision" value="approve">Approve and publish</Submit><Submit name="decision" value="reject" className="btn btn-quiet">Return to author</Submit></div>
      </ActionForm>
    </li>
  );
}

/** Submissions and reports. The page that shows this must check the viewer's role first. */
export async function reviewQueue(p: ViewProps["search"], base: string) {
  const view = p.view === "reports" || p.view === "closed" ? p.view : "submissions";
  const page = pageNumber(p.page);
  const o = { limit: size, offset: (page - 1) * size };
  const [submissions, open, closed] = await Promise.all([listRevisions({ status: "pending", ...(view === "submissions" ? o : { limit: 1 }) }), listReports("open", view === "reports" ? o : { limit: 1 }), view === "closed" ? listReports("closed", o) : null]);
  const reports = view === "reports" ? open : closed;
  const total = view === "submissions" ? submissions.total : reports!.total;
  return <>
    <Tabs items={[{ label: `Submissions (${submissions.total})`, href: base, current: view === "submissions" }, { label: `Open reports (${open.total})`, href: `${base}?view=reports`, current: view === "reports" }, { label: "Closed reports", href: `${base}?view=closed`, current: view === "closed" }]} />
    {!total ? <Empty>{view === "submissions" ? "Nothing is waiting for review." : view === "reports" ? "There are no open reports." : "No reports have been closed yet."}</Empty>
      : view === "submissions" ? <ul>{await Promise.all(submissions.items.map(submission))}</ul>
      : <ul>{reports!.items.map((r) => (
        <li key={r.id} className="border-b border-[#8c9095] py-6 first:pt-0">
          <h2 className="text-[1.3rem]">{reasonLabels[r.reason]}: <Link href={articlePath(r.articleSlug)}>{r.articleTitle}</Link></h2>
          <p className="mt-1 text-muted">Reported by {r.reporter ? <Link href={`/contributors/${r.reporter}`}>{r.reporter}</Link> : "a deleted account"}, <Ago date={r.createdAt} />{r.revisionNumber && <>, about <Link href={revisionPath(r.articleSlug, r.revisionNumber)}>revision {r.revisionNumber}</Link></>}</p>
          {r.quote && <blockquote className="mt-3 border-l-3 border-line pl-4 font-read text-[1.0625rem] text-muted">{r.quote}</blockquote>}
          <p className="mt-3 max-w-[70ch] font-read text-[1.0625rem] whitespace-pre-wrap">{r.details}</p>
          {r.evidenceUrl && <p className="mt-2 [overflow-wrap:anywhere]">Evidence: <a href={r.evidenceUrl} rel="nofollow ugc noopener">{r.evidenceUrl}</a></p>}
          {view === "reports" ? (
            <ActionForm action={updateReport} className="mt-4 max-w-[44rem] space-y-4">
              <input type="hidden" name="reportId" value={r.id} />
              <SelectField name="status" label="Decision" defaultValue={r.status} options={[{ value: "open", label: "Open" }, { value: "reviewing", label: "Being reviewed" }, { value: "resolved", label: "Resolved: the article was fixed" }, { value: "dismissed", label: "Dismissed: no change needed" }]} />
              <TextArea name="note" label="Note to the reporter" rows={2} defaultValue={r.resolutionNote} hint="Required when you resolve or dismiss a report." />
              <div className="flex flex-wrap items-center gap-5"><Submit>Save</Submit><Link href={editPath(r.articleSlug)}>Edit the article</Link></div>
            </ActionForm>
          ) : <p className="notice mt-3">{r.status === "resolved" ? "Resolved" : "Dismissed"} by {r.resolver ?? "a deleted account"}{r.resolvedAt && <>, <Ago date={r.resolvedAt} /></>}. {r.resolutionNote}</p>}
        </li>))}</ul>}
    <Pagination {...{ total, page, size }} href={(n) => `${base}?view=${view}&page=${n}`} />
  </>;
}
