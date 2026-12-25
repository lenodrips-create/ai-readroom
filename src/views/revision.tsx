import Link from "next/link";
import { ArticleBody } from "@/components/article-body";
import { ArticleTabs } from "@/components/article-tabs";
import { Author } from "@/components/revision-list";
import { SourceList } from "@/components/sources";
import { Day } from "@/components/ui";
import { articlePath, comparePath } from "@/lib/site";
import { getArticle, getRevision } from "@/data/articles";
import { NotFound } from "@/data/viewer";
import type { ViewProps } from "./view";

export default async function RevisionPage({ search: p }: ViewProps) {
  const { article: slug = "", number = "" } = p;
  if (!/^\d{1,9}$/.test(number)) throw new NotFound();
  const [r, a] = await Promise.all([getRevision({ slug, number: Number(number) }), getArticle(slug)]);
  if (!r) throw new NotFound();
  const state = r.status === "pending" ? "This revision is waiting for review and has not been published." : r.status === "rejected" ? `This revision was not published. ${r.reviewNote}` : r.status === "draft" ? "This is an unpublished draft."
    : a?.revisionId === r.id ? "This is the current version." : "This is an old version. It may contain errors that have since been fixed.";
  return <>
    <ArticleTabs slug={slug} current="history" />
    <p className="notice mb-6">{state} Revision {r.number} by <Author r={r} />, <Day date={r.createdAt} />. {a?.revisionId !== r.id && <Link href={articlePath(slug)}>Read the current version</Link>}{r.number > 1 && <> <Link href={comparePath(slug, r.number)}>See what changed</Link></>}</p>
    <article className="max-w-[52rem]">
      <h1 className="text-[2rem] sm:text-[2.6rem]">{r.title}</h1>
      <p className="mt-3 mb-7 font-read text-[1.2rem] text-muted">{r.summary}</p>
      <ArticleBody content={r.content} sourceCount={r.sources.length} />
      {r.sources.length > 0 && <section className="mt-10"><h2 className="mb-4 border-b border-line pb-2 text-[1.55rem]">References</h2><SourceList sources={r.sources} /></section>}
    </article>
  </>;
}
