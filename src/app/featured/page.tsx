import type { Metadata } from "next";
import { ArticleList, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { listArticles } from "@/server/articles";

export const metadata: Metadata = { title: "Featured articles" };
const size = 25;
export default async function Featured({ searchParams }: PageProps<"/featured">) {
  const page = pageNumber((await searchParams).page);
  const { items, total } = await listArticles({ featured: true, limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle intro="Articles chosen by moderators. The most recent choice appears on the homepage.">Featured articles</PageTitle>
    {items.length ? <ArticleList items={items} /> : <Empty>Nothing is featured right now.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/featured?page=${n}`} />
  </>;
}
