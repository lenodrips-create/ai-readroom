import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleBody } from "@/components/article-body";
import { ArticleTabs } from "@/components/article-tabs";
import { Author } from "@/components/revision-list";
import { SourceList } from "@/components/sources";
import { Day } from "@/components/ui";
import { articlePath } from "@/lib/site";
import { getArticle, getRevision } from "@/server/articles";
import { getViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Article revision", robots: { index: false } };
export default async function RevisionPage({ params }: PageProps<"/wiki/[slug]/revisions/[number]">) {
  const { slug, number } = await params;
  if (!/^\d{1,9}$/.test(number)) notFound();
  const viewer = await getViewer();
  const [r, a] = await Promise.all([getRevision(viewer?.id ?? null, { slug, number: Number(number) }), getArticle(slug, viewer?.id ?? null)]);
  if (!r) notFound();
  const state = r.status === "pending" ? "This revision is waiting for review and has not been published." : r.status === "rejected" ? `This revision was not published. ${r.reviewNote}` : r.status === "draft" ? "This is an unpublished draft."
    : a?.revisionId === r.id ? "This is the current version." : "This is an old version. It may contain errors that have since been fixed.";
  return <>
    <ArticleTabs slug={slug} current="history" />
    <p className="notice mb-6">{state} Revision {r.number} by <Author r={r} />, <Day date={r.createdAt} />. {a?.revisionId !== r.id && <Link href={articlePath(slug)}>Read the current version</Link>}{r.number > 1 && <> <Link href={`${articlePath(slug)}/compare?to=${r.number}`}>See what changed</Link></>}</p>
    <article className="max-w-[52rem]">
      <h1 className="text-[2rem] sm:text-[2.6rem]">{r.title}</h1>
      <p className="mt-3 mb-7 font-read text-[1.2rem] text-muted">{r.summary}</p>
      <ArticleBody content={r.content} sourceCount={r.sources.length} />
      {r.sources.length > 0 && <section className="mt-10"><h2 className="mb-4 border-b border-line pb-2 text-[1.55rem]">References</h2><SourceList sources={r.sources} /></section>}
    </article>
  </>;
}
