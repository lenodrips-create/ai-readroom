import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageTitle } from "@/components/ui";
import { tagLabel } from "@/lib/format";
import { listTags } from "@/server/articles";

export const metadata: Metadata = { title: "Tags" };
export default async function Tags() {
  const tags = await listTags(1000);
  return <>
    <PageTitle>Tags</PageTitle>
    {tags.length ? <ul className="gap-x-10 font-read text-[1.1rem] sm:columns-2 xl:columns-3">{tags.map((t) => <li key={t.slug}><Link className="inline-block py-1" href={`/tags/${t.slug}`}>{tagLabel(t.slug)}</Link> <span className="text-muted">{t.count}</span></li>)}</ul> : <Empty>No tags are in use yet.</Empty>}
  </>;
}
