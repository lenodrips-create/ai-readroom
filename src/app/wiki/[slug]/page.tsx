import type { Metadata } from "next";
import { Live } from "@/components/live";
import { allCards, getArticle } from "@/data/articles";
import { configured } from "@/data/client";
import { jsonForScript } from "@/lib/export";
import { absoluteUrl, articlePath, rawPath, site } from "@/lib/site";
import type { Article } from "@/lib/types";
import view from "@/views/article";
import { paths, prerender } from "../../prerender";

type Props = PageProps<"/wiki/[slug]">;
export const generateStaticParams = () => paths("slug", async () => (await allCards()).map((a) => a.slug));
const load = async (props: Props) => configured ? getArticle((await props.params).slug) : null;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const a = await load(props);
  if (!a) return { title: "Article not found" };
  const url = absoluteUrl(articlePath(a.slug));
  return { title: a.title, description: a.summary, alternates: { canonical: url, types: { "text/markdown": absoluteUrl(rawPath(a.slug, "md")), "application/json": absoluteUrl(rawPath(a.slug, "json")) } },
    openGraph: { type: "article", title: a.title, description: a.summary, url, modifiedTime: a.updatedAt.toISOString() } };
}
/** What search engines read about the article. */
const structured = (a: Article) => ({ "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.summary, url: absoluteUrl(articlePath(a.slug)), datePublished: a.publishedAt, dateModified: a.updatedAt, version: a.revisionNumber,
  license: site.license.url, keywords: a.tags.join(", "), articleSection: a.categoryName, wordCount: a.wordCount, publisher: { "@type": "Organization", name: site.name, url: absoluteUrl("/") },
  citation: a.sources.map((s) => ({ "@type": "CreativeWork", name: s.title, author: s.authors, url: s.doi ? `https://doi.org/${s.doi}` : s.url })) });

export default async function Page(props: Props) {
  const params = await props.params;
  const a = await load(props);
  return <>
    {a && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(structured(a)) }} />}
    <Live view="article" params={params}>{await prerender(view, params)}</Live>
  </>;
}
