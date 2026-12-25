import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { tagLabel } from "@/lib/format";
import { listArticles } from "@/server/articles";

type Props = PageProps<"/tags/[slug]">;
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: `Tag: ${tagLabel((await params).slug)}` });
const size = 25;
export default async function Tag({ params, searchParams }: Props) {
  const { slug } = await params;
  const page = pageNumber((await searchParams).page);
  const { items, total } = await listArticles({ tag: slug, limit: size, offset: (page - 1) * size });
  if (!total) notFound();
  return <><PageTitle eyebrow="Tag">{tagLabel(slug)}</PageTitle><ArticleList items={items} /><Pagination {...{ total, page, size }} href={(n) => `/tags/${slug}?page=${n}`} /></>;
}
