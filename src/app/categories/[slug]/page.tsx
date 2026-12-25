import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArticleList, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { listArticles, listCategories } from "@/server/articles";

type Props = PageProps<"/categories/[slug]">;
const find = async (props: Props) => { const { slug } = await props.params; return (await listCategories()).find((c) => c.slug === slug); };
export async function generateMetadata(props: Props): Promise<Metadata> { const c = await find(props); return { title: c?.name ?? "Subject not found", description: c?.description }; }
const size = 25;
export default async function Subject(props: Props) {
  const c = await find(props);
  if (!c) notFound();
  const page = pageNumber((await props.searchParams).page);
  const { items, total } = await listArticles({ category: c.slug, limit: size, offset: (page - 1) * size });
  return <>
    <PageTitle eyebrow="Subject" intro={c.description}>{c.name}</PageTitle>
    {items.length ? <ArticleList items={items} /> : <Empty action={<Link className="btn" href={`/new?subject=${c.slug}`}>New article</Link>}>There are no articles in this subject yet. You can write the first one.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/categories/${c.slug}?page=${n}`} />
  </>;
}
