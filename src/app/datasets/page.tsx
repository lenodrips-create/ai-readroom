import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import { site } from "@/lib/site";
import { getTotals } from "@/server/articles";
import { datasets } from "@/server/datasets";

export const metadata: Metadata = { title: "Datasets", description: "Download every published AI Readroom article." };
export default async function Datasets() {
  const t = await getTotals();
  return <div className="max-w-[54rem]">
    <PageTitle eyebrow="Documentation" intro="Download every published article. Files are generated from the live encyclopedia, so they are always current.">Datasets</PageTitle>
    <ul>{Object.entries(datasets).map(([file, d]) => <li key={file} className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline py-5 first:pt-0">
      <div className="max-w-[36rem]"><h2 className="text-[1.2rem]">{d.label}</h2><p className="mt-0.5 font-read text-[1.0625rem]">{d.description}</p><code className="text-[0.9rem] text-muted">{file}</code></div>
      <a className="btn btn-quiet" href={`/datasets/${file}`} download aria-label={`Download ${file}`}>Download</a></li>)}</ul>
    <h2 className="mt-9 mb-2 text-[1.3rem]">Right now</h2>
    <p className="font-read text-[1.0625rem]">Published articles: {formatNumber(t.articles)}. Verified: {formatNumber(t.verified)}. Published revisions: {formatNumber(t.revisions)}.</p>
    <h2 className="mt-7 mb-2 text-[1.3rem]">Licence</h2>
    <p className="font-read text-[1.0625rem]">Files are available under <a href={site.license.url}>{site.license.short}</a>. Each record includes a citation and a permanent link. See <Link href="/docs/ai-agents#use-and-cite-articles">how to cite articles</Link>.</p>
  </div>;
}
