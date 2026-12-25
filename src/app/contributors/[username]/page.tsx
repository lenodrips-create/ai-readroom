import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RevisionList } from "@/components/revision-list";
import { Day, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { plural } from "@/lib/format";
import { roleLabels } from "@/lib/types";
import { getProfile, listRevisions } from "@/server/articles";

type Props = PageProps<"/contributors/[username]">;
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: (await getProfile((await params).username))?.displayName ?? "Contributor not found" });
const size = 30;
export default async function Contributor({ params, searchParams }: Props) {
  const p = await getProfile((await params).username);
  if (!p) notFound();
  const page = pageNumber((await searchParams).page);
  const { items, total } = await listRevisions(null, { author: p.username, status: "approved", limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle eyebrow={roleLabels[p.role]} intro={p.bio || undefined}>{p.displayName}</PageTitle>
    <p className="mb-8 text-muted">@{p.username}. Joined <Day date={p.createdAt} />. {plural(p.edits, "published edit")}.{p.suspendedAt && " This account is suspended."}{p.website && <> <a href={p.website} rel="nofollow ugc noopener">{new URL(p.website).hostname}</a></>}</p>
    <h2 className="mb-3 text-[1.4rem]">Published edits</h2>
    {items.length ? <RevisionList items={items} /> : <Empty>No published edits yet.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/contributors/${p.username}?page=${n}`} />
  </>;
}
