import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/article-body";
import { ArticleTabs } from "@/components/article-tabs";
import { Columns } from "@/components/columns";
import { CopyButton } from "@/components/copy-button";
import { ModeratorTools } from "@/components/moderator-tools";
import { Rating } from "@/components/rating";
import { SourceList } from "@/components/sources";
import { Day, VerificationLabel } from "@/components/ui";
import { citation, jsonForScript } from "@/lib/export";
import { formatNumber, plural, tagLabel } from "@/lib/format";
import { extractHeadings, readingMinutes } from "@/lib/markdown";
import { absoluteUrl, articlePath, site } from "@/lib/site";
import { verificationMeaning } from "@/lib/types";
import { getArticle, myRating, relatedArticles } from "@/server/articles";
import { canModerate, getViewer } from "@/server/viewer";

type Props = PageProps<"/wiki/[slug]">;
const load = async (props: Props) => {
  const [{ slug }, viewer] = await Promise.all([props.params, getViewer()]);
  return { viewer, article: await getArticle(slug, viewer?.id ?? null) };
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { article: a } = await load(props);
  if (!a) return { title: "Article not found" };
  const url = absoluteUrl(articlePath(a.slug));
  return { title: a.title, description: a.summary, alternates: { canonical: url, types: { "text/markdown": `${url}.md`, "application/json": absoluteUrl(`/api/v1/articles/${a.slug}`) } },
    openGraph: { type: "article", title: a.title, description: a.summary, url, modifiedTime: a.updatedAt.toISOString() }, ...(a.status === "published" ? {} : { robots: { index: false } }) };
}

export default async function ArticlePage(props: Props) {
  const { viewer, article: a } = await load(props);
  if (!a) notFound();
  const live = a.status === "published";
  const [related, mine] = await Promise.all([live ? relatedArticles(a.id) : [], viewer && live ? myRating(viewer.id, a.id) : null]);
  const headings = extractHeadings(a.content).filter((h) => h.depth <= 3);
  const cite = citation(a);
  const structured = { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.summary, url: absoluteUrl(articlePath(a.slug)), datePublished: a.publishedAt, dateModified: a.updatedAt, version: a.revisionNumber,
    license: site.license.url, keywords: a.tags.join(", "), articleSection: a.categoryName, wordCount: a.wordCount, publisher: { "@type": "Organization", name: site.name, url: site.url },
    citation: a.sources.map((s) => ({ "@type": "CreativeWork", name: s.title, author: s.authors, url: s.doi ? `https://doi.org/${s.doi}` : s.url })) };
  return (
    <Columns rail={<div className="space-y-7">
      <section>
        <h2 className="mb-2 text-[1.2rem]">Reliability</h2>
        <p><VerificationLabel status={a.verification} />{a.verifiedAt && <span className="text-muted">, <Day date={a.verifiedAt} /></span>}</p>
        <p className="mt-1 text-[0.95rem] text-muted">{verificationMeaning[a.verification]}{a.verifiedBy && <> Checked by <Link href={`/contributors/${a.verifiedBy}`}>{a.verifiedBy}</Link>.</>}</p>
        {a.verificationNote && <p className="notice mt-3 text-[0.95rem]">{a.verificationNote}</p>}
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-[0.95rem] [&_dt]:text-muted">
          <dt>Sources</dt><dd>{a.sources.length}</dd>
          <dt>Quality</dt><dd>{a.ratingAverage === null ? "Not rated yet" : `${a.ratingAverage.toFixed(1)} of 5 (${plural(a.ratingCount, "rating")})`}</dd>
          <dt>Revision</dt><dd><Link href={`${articlePath(a.slug)}/history`}>{a.revisionNumber}</Link>, <Day date={a.updatedAt} /></dd>
          <dt>Length</dt><dd>{formatNumber(a.wordCount)} words, {readingMinutes(a.wordCount)} min</dd>
        </dl>
      </section>
      {live && <section className="no-print border-t border-line pt-5">
        {viewer ? <Rating articleId={a.id} slug={a.slug} mine={mine} /> : <p><Link href={`/login?next=${articlePath(a.slug)}`}>Sign in</Link> to rate this article.</p>}
      </section>}
      {live && <section className="border-t border-line pt-5">
        <h2 className="mb-2 text-[1.2rem]">Use this article</h2>
        <ul className="mb-4 space-y-1"><li><a href={`${articlePath(a.slug)}.md`}>Markdown</a></li><li><a href={`/api/v1/articles/${a.slug}`}>JSON</a></li><li><Link href="/docs/ai-agents">API and MCP guide</Link></li></ul>
        <p className="mb-3 text-[0.95rem] text-muted [overflow-wrap:anywhere]">{cite.text}</p>
        <div className="no-print flex flex-wrap gap-2"><CopyButton label="Copy citation" text={cite.text} /><CopyButton label="Copy BibTeX" text={cite.bibtex} /></div>
      </section>}
      {related.length > 0 && <section className="border-t border-line pt-5">
        <h2 className="mb-2 text-[1.2rem]">Related articles</h2>
        <ul className="space-y-1.5">{related.map((r) => <li key={r.id}><Link href={articlePath(r.slug)} className="font-read text-[1.1rem] font-semibold">{r.title}</Link></li>)}</ul>
      </section>}
    </div>}>
      <ArticleTabs slug={a.slug} current="read" />
      {!live && <p className="notice mb-6">{a.status === "draft" ? "This is a draft. Only you and moderators can see it." : a.status === "pending" ? "This article is waiting for review. Only you and moderators can see it." : "This article is archived and hidden from readers."}</p>}
      <article>
        <header className="mb-6">
          {a.categorySlug && <p className="eyebrow"><Link href={`/categories/${a.categorySlug}`} className="text-muted">{a.categoryName}</Link></p>}
          <h1 className="mt-1.5 text-[2rem] sm:text-[2.6rem]">{a.title}</h1>
          <p className="mt-3 font-read text-[1.2rem] leading-[1.45] text-muted">{a.summary}</p>
        </header>
        {headings.length > 2 && (
          <details open className="mb-7 border border-line bg-wash px-4 py-3">
            <summary className="font-semibold text-ink">Contents</summary>
            <ol className="mt-2 space-y-1">{headings.map((h) => <li key={h.id} className={h.depth === 3 ? "pl-5" : ""}><a href={`#${h.id}`}>{h.text}</a></li>)}</ol>
          </details>
        )}
        <ArticleBody content={a.content} sourceCount={a.sources.length} />
        <section className="mt-10">
          <h2 className="mb-4 border-b border-line pb-2 text-[1.55rem]">References</h2>
          {a.sources.length ? <SourceList sources={a.sources} /> : <p className="font-read text-[1.0625rem]">This article has no sources yet. <Link href={`${articlePath(a.slug)}/edit`}>Add one</Link>.</p>}
        </section>
        {a.tags.length > 0 && <p className="mt-8 border-t border-line pt-4"><span className="mr-3 text-muted">Tags</span>{a.tags.map((t) => <Link key={t} href={`/tags/${t}`} className="mr-4 inline-block">{tagLabel(t)}</Link>)}</p>}
      </article>
      {canModerate(viewer) && <ModeratorTools article={a} />}
      {live && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonForScript(structured) }} />}
    </Columns>
  );
}
