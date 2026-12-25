import { NotFound } from "@/data/viewer";
import Link from "next/link";
import { ArticleList, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { listArticles, listCategories } from "@/data/articles";
import { setTitle, type ViewProps } from "./view";

const size = 25;
export default async function Subject({ params: { slug }, search }: ViewProps) {
  const c = (await listCategories()).find((x) => x.slug === slug);
  if (!c) throw new NotFound();
  setTitle(c.name);
  const page = pageNumber(search.page);
  const { items, total } = await listArticles({ category: c.slug, limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle eyebrow="Subject" intro={c.description}>{c.name}</PageTitle>
    {items.length ? <ArticleList items={items} /> : <Empty action={<Link className="btn" href={`/new?subject=${c.slug}`}>New article</Link>}>There are no articles in this subject yet. You can write the first one.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/categories/${c.slug}?page=${n}`} />
  </>;
}
