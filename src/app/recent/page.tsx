import type { Metadata } from "next";
import { RevisionList } from "@/components/revision-list";
import { ArticleList, Empty, PageTitle, pageNumber, Pagination, Tabs } from "@/components/ui";
import { listArticles, listRevisions } from "@/server/articles";

export const metadata: Metadata = { title: "Recent changes" };
const size = 30;
export default async function Recent({ searchParams }: PageProps<"/recent">) {
  const p = await searchParams;
  const show = p.show === "new" || p.show === "updated" ? p.show : "all";
  const page = pageNumber(p.page);
  const o = { limit: size, offset: (page - 1) * size };
  const revisions = show === "all" ? await listRevisions(null, { ...o, status: "approved" }) : null;
  const articles = show === "all" ? null : await listArticles({ ...o, sort: show === "new" ? "published" : "updated", revised: show === "updated" });
  const total = (revisions ?? articles)!.total;
  return <>
    <PageTitle>Recent changes</PageTitle>
    <Tabs items={[{ label: "All changes", href: "/recent", current: show === "all" }, { label: "New articles", href: "/recent?show=new", current: show === "new" }, { label: "Updated articles", href: "/recent?show=updated", current: show === "updated" }]} />
    {!total ? <Empty>{show === "updated" ? "No published article has been revised yet." : "Nothing has been published yet."}</Empty> : revisions ? <RevisionList items={revisions.items} /> : <ArticleList items={articles!.items} />}
    <Pagination {...{ total, page, size }} href={(n) => `/recent?show=${show}&page=${n}`} />
  </>;
}
