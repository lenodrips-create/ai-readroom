import type { Metadata } from "next";
import Link from "next/link";
import { ArticleList, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { plural } from "@/lib/format";
import { type Verification, verificationLabels, verificationStatuses } from "@/lib/types";
import { listArticles } from "@/server/articles";

export const metadata: Metadata = { title: "All articles" };
const size = 25;
export default async function Articles({ searchParams }: PageProps<"/articles">) {
  const p = await searchParams;
  const page = pageNumber(p.page);
  const status = verificationStatuses.find((v) => v === p.status) as Verification | undefined;
  const { items, total } = await listArticles({ verification: status, limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle intro={`${plural(total, "article")}, most recently updated first.`}>All articles</PageTitle>
    <nav aria-label="Filter by verification" className="mb-6 flex flex-wrap gap-x-5 gap-y-1.5">
      <Link href="/articles" aria-current={status ? undefined : "page"} className={status ? "" : "font-semibold text-ink"}>Any status</Link>
      {verificationStatuses.map((v) => <Link key={v} href={`/articles?status=${v}`} aria-current={status === v ? "page" : undefined} className={status === v ? "font-semibold text-ink" : ""}>{verificationLabels[v]}</Link>)}
    </nav>
    {items.length ? <ArticleList items={items} /> : <Empty>No articles have this status.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/articles?${status ? `status=${status}&` : ""}page=${n}`} />
  </>;
}
