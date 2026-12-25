import { NotFound } from "@/data/viewer";
import { RevisionList } from "@/components/revision-list";
import { Day, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { plural } from "@/lib/format";
import { roleLabels } from "@/lib/types";
import { getProfile, listRevisions } from "@/data/articles";
import { setTitle, type ViewProps } from "./view";

const size = 30;
export default async function Contributor({ params, search }: ViewProps) {
  const p = await getProfile(params.username);
  if (!p) throw new NotFound();
  setTitle(p.displayName);
  const page = pageNumber(search.page);
  const { items, total } = await listRevisions({ author: p.username, status: "approved", limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle eyebrow={roleLabels[p.role]} intro={p.bio || undefined}>{p.displayName}</PageTitle>
    <p className="mb-8 text-muted">@{p.username}. Joined <Day date={p.createdAt} />. {plural(p.edits, "published edit")}.{p.suspendedAt && " This account is suspended."}{p.website && <> <a href={p.website} rel="nofollow ugc noopener">{new URL(p.website).hostname}</a></>}</p>
    <h2 className="mb-3 text-[1.4rem]">Published edits</h2>
    {items.length ? <RevisionList items={items} /> : <Empty>No published edits yet.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/contributors/${p.username}?page=${n}`} />
  </>;
}
