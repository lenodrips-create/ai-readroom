import { ArticleList, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { listArticles } from "@/data/articles";
import type { ViewProps } from "./view";

const size = 25;
export default async function Featured({ search: p }: ViewProps) {
  const page = pageNumber(p.page);
  const { items, total } = await listArticles({ featured: true, limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle intro="Articles chosen by moderators. The most recent choice appears on the homepage.">Featured articles</PageTitle>
    {items.length ? <ArticleList items={items} /> : <Empty>Nothing is featured right now.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/featured?page=${n}`} />
  </>;
}
