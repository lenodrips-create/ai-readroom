import Link from "next/link";
import { NotFound } from "@/data/viewer";
import { ArticleTabs } from "@/components/article-tabs";
import { RevisionDiff } from "@/components/diff-view";
import { Author } from "@/components/revision-list";
import { Ago, PageTitle } from "@/components/ui";
import { revisionPath } from "@/lib/site";
import type { Revision } from "@/lib/types";
import { getRevision, listCategories } from "@/data/articles";
import type { ViewProps } from "./view";

const num = (v: unknown) => (typeof v === "string" && /^\d{1,9}$/.test(v) ? Number(v) : null);
function Side({ r, slug, label }: { r: Revision; slug: string; label: string }) {
  return <p><span className="text-muted">{label}</span> <Link href={revisionPath(slug, r.number)}>Revision {r.number}</Link> by <Author r={r} />, <Ago date={r.createdAt} /></p>;
}
export default async function Compare({ search: p }: ViewProps) {
  const slug = p.article ?? "";
  const toNumber = num(p.to);
  const to = toNumber ? await getRevision({ slug, number: toNumber }) : null;
  if (!to) throw new NotFound();
  const fromNumber = num(p.from);
  const from = fromNumber ? await getRevision({ slug, number: fromNumber }) : to.baseId ? await getRevision({ id: to.baseId }) : null;
  if (fromNumber && !from) throw new NotFound();
  return <>
    <ArticleTabs slug={slug} current="history" />
    <PageTitle>Compare: {to.title}</PageTitle>
    <div className="mb-6 grid gap-3 sm:grid-cols-2">{from ? <Side slug={slug} r={from} label="Before:" /> : <p className="text-muted">Before: nothing. This is the first version.</p>}<Side slug={slug} r={to} label="After:" /></div>
    <RevisionDiff from={from} to={to} categories={await listCategories()} />
  </>;
}
