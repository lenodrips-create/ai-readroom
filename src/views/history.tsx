import Link from "next/link";
import { ActionForm, Submit } from "@/components/action-form";
import { ArticleTabs } from "@/components/article-tabs";
import { Author } from "@/components/revision-list";
import { Ago, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { historyPath, href, revisionPath } from "@/lib/site";
import { getArticle, listRevisions } from "@/data/articles";
import { restoreRevision } from "@/actions/moderation";
import { canModerate, getViewer, NotFound } from "@/data/viewer";
import type { ViewProps } from "./view";

const size = 50;
export default async function History({ search: p }: ViewProps) {
  const slug = p.article ?? "";
  const [viewer, a] = await Promise.all([getViewer(), getArticle(slug)]);
  if (!a) throw new NotFound();
  const page = pageNumber(p.page);
  const { items, total } = await listRevisions({ slug, status: "approved", limit: size, offset: (page - 1) * size });
  return <>
    <ArticleTabs slug={slug} current="history" />
    <PageTitle intro="Every published version is kept. Choose two to compare.">History: {a.title}</PageTitle>
    <form action={href("/compare")} id="compare"><input type="hidden" name="article" value={slug} />{total > 1 && <button className="btn btn-quiet mb-4">Compare selected</button>}</form>
    <div className="overflow-x-auto"><table className="table">
      <thead><tr>{total > 1 && <><th>From</th><th>To</th></>}<th>Revision</th><th>Change</th><th>Author</th><th>Length</th><th>When</th>{canModerate(viewer) && <th><span className="sr-only">Restore</span></th>}</tr></thead>
      <tbody>{items.map((r, i) => <tr key={r.id}>
        {total > 1 && <><td><input form="compare" type="radio" name="from" value={r.number} defaultChecked={i === 1} aria-label={`Compare from revision ${r.number}`} className="size-5" /></td><td><input form="compare" type="radio" name="to" value={r.number} defaultChecked={i === 0} aria-label={`Compare to revision ${r.number}`} className="size-5" /></td></>}
        <td className="whitespace-nowrap"><Link href={revisionPath(slug, r.number)}>{r.number}</Link>{r.id === a.revisionId && <span className="text-muted"> current</span>}</td>
        <td>{r.editSummary || <span className="text-muted">No note</span>}</td><td><Author r={r} /></td><td>{formatNumber(r.size)}</td><td className="whitespace-nowrap"><Ago date={r.createdAt} /></td>
        {canModerate(viewer) && <td>{r.id !== a.revisionId && <ActionForm action={restoreRevision} confirm={`Restore revision ${r.number}? It becomes the newest version, and nothing is deleted.`}><input type="hidden" name="revisionId" value={r.id} /><Submit className="text-link hover:underline">Restore</Submit></ActionForm>}</td>}
      </tr>)}</tbody>
    </table></div>
    <Pagination {...{ total, page, size }} href={(n) => `${historyPath(slug)}&page=${n}`} />
  </>;
}
