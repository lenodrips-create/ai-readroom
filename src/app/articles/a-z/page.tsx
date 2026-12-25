import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { articlePath } from "@/lib/site";
import { listArticles } from "@/server/articles";

export const metadata: Metadata = { title: "A–Z index" };
const letters = [..."abcdefghijklmnopqrstuvwxyz", "0-9"];
const size = 200;
export default async function Index({ searchParams }: PageProps<"/articles/a-z">) {
  const p = await searchParams;
  const page = pageNumber(p.page);
  const letter = letters.find((l) => l === p.letter);
  const { items, total } = await listArticles({ letter, sort: "title", limit: size, offset: (page - 1) * size });
  const groups = Map.groupBy(items, (a) => (/^[a-z]/i.test(a.title) ? a.title[0].toUpperCase() : "0–9"));
  return <>
    <PageTitle>A–Z index</PageTitle>
    <nav aria-label="Letters" className="mb-7 flex flex-wrap gap-1">
      {[undefined, ...letters].map((l) => <Link key={l ?? "all"} href={l ? `/articles/a-z?letter=${l}` : "/articles/a-z"} aria-current={l === letter ? "page" : undefined}
        className={`flex h-10 min-w-10 items-center justify-center px-2 ${l === letter ? "bg-ink text-white" : "hover:bg-wash"}`}>{l ? l.toUpperCase() : "All"}</Link>)}
    </nav>
    {items.length ? <div className="gap-x-10 sm:columns-2">
      {[...groups].map(([l, list]) => <section key={l} className="mb-6 break-inside-avoid"><h2 className="mb-1.5 border-b border-line pb-1 text-[1.3rem]">{l}</h2>
        <ul className="font-read text-[1.1rem]">{list.map((a) => <li key={a.id}><Link className="inline-block py-1" href={articlePath(a.slug)}>{a.title}</Link></li>)}</ul></section>)}
    </div> : <Empty>No article titles start with {letter?.toUpperCase()}.</Empty>}
    <Pagination {...{ total, page, size }} href={(n) => `/articles/a-z?${letter ? `letter=${letter}&` : ""}page=${n}`} />
  </>;
}
