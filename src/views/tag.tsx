import { NotFound } from "@/data/viewer";
import { ArticleList, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { tagLabel } from "@/lib/format";
import { listArticles } from "@/data/articles";
import { setTitle, type ViewProps } from "./view";

const size = 25;
export default async function Tag({ params: { slug }, search }: ViewProps) {
  const page = pageNumber(search.page);
  const { items, total } = await listArticles({ tag: slug, limit: size, offset: (page - 1) * size });
  if (!total) throw new NotFound();
  setTitle(`Tag: ${tagLabel(slug)}`);
  return <><PageTitle eyebrow="Tag">{tagLabel(slug)}</PageTitle><ArticleList items={items} /><Pagination {...{ total, page, size }} href={(n) => `/tags/${slug}?page=${n}`} /></>;
}
