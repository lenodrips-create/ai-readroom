import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleTabs } from "@/components/article-tabs";
import { RevisionDiff } from "@/components/diff-view";
import { Author } from "@/components/revision-list";
import { Ago, PageTitle } from "@/components/ui";
import { articlePath } from "@/lib/site";
import type { Revision } from "@/lib/types";
import { getRevision, listCategories } from "@/server/articles";
import { getViewer } from "@/server/viewer";

export const metadata: Metadata = { title: "Compare revisions", robots: { index: false } };
const num = (v: unknown) => (typeof v === "string" && /^\d{1,9}$/.test(v) ? Number(v) : null);
function Side({ r, slug, label }: { r: Revision; slug: string; label: string }) {
  return <p><span className="text-muted">{label}</span> <Link href={`${articlePath(slug)}/revisions/${r.number}`}>Revision {r.number}</Link> by <Author r={r} />, <Ago date={r.createdAt} /></p>;
}
export default async function Compare({ params, searchParams }: PageProps<"/wiki/[slug]/compare">) {
  const [{ slug }, p, viewer] = await Promise.all([params, searchParams, getViewer()]);
  const id = viewer?.id ?? null;
  const toNumber = num(p.to);
  const to = toNumber ? await getRevision(id, { slug, number: toNumber }) : null;
  if (!to) notFound();
  const fromNumber = num(p.from);
  const from = fromNumber ? await getRevision(id, { slug, number: fromNumber }) : to.baseId ? await getRevision(id, { id: to.baseId }) : null;
  if (fromNumber && !from) notFound();
  return <>
    <ArticleTabs slug={slug} current="history" />
    <PageTitle>Compare: {to.title}</PageTitle>
    <div className="mb-6 grid gap-3 sm:grid-cols-2">{from ? <Side slug={slug} r={from} label="Before:" /> : <p className="text-muted">Before: nothing. This is the first version.</p>}<Side slug={slug} r={to} label="After:" /></div>
    <RevisionDiff from={from} to={to} categories={await listCategories()} />
  </>;
}
