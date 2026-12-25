import Link from "next/link";
import { SearchBox } from "@/components/search-box";
import { ArticleList, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { plural } from "@/lib/format";
import { listCategories, search } from "@/data/articles";
import type { ViewProps } from "./view";

const size = 20;
/** Search results mark matches with ⟦ ⟧, which are turned into elements here so no HTML is ever injected. */
const highlight = (text: string) => text.split(/(⟦[^⟧]*⟧)/).map((part, i) => part.startsWith("⟦") ? <mark key={i} className="bg-transparent font-semibold text-ink">{part.slice(1, -1)}</mark> : part.replace(/[⟦⟧]/g, ""));

export default async function Search({ search: p }: ViewProps) {
  const q = (typeof p.q === "string" ? p.q : "").trim().slice(0, 300);
  const categories = await listCategories();
  const subject = categories.find((c) => c.slug === p.subject);
  const page = Math.min(50, pageNumber(p.page));
  const result = q ? await search(q, { category: subject?.slug, limit: size, offset: (page - 1) * size }) : null;
  const link = (s?: string, n?: number) => `/search?${new URLSearchParams({ q, ...(s ? { subject: s } : {}), ...(n ? { page: String(n) } : {}) })}`;
  return <>
    <PageTitle>{q ? <>Results for “{q}”</> : "Search"}</PageTitle>
    <SearchBox key={q} defaultValue={q} hidden={subject ? { subject: subject.slug } : {}} />
    {result && <>
      <nav aria-label="Filter by subject" className="mt-4 mb-6 flex flex-wrap gap-x-5 gap-y-1.5">
        {[undefined, ...categories].map((c) => <Link key={c?.slug ?? "all"} href={link(c?.slug)} aria-current={c?.slug === subject?.slug ? "page" : undefined} className={c?.slug === subject?.slug ? "font-semibold text-ink" : ""}>{c?.name ?? "All subjects"}</Link>)}
      </nav>
      {result.items.length ? <>
        <p className="mb-4 text-muted">{plural(result.total, "article")} found.</p>
        <ArticleList items={result.items} excerpts={Object.fromEntries(result.items.map((h) => [h.id, highlight(h.excerpt)]))} />
        <Pagination total={Math.min(result.total, 1000)} page={page} size={size} href={(n) => link(subject?.slug, n)} />
      </> : <Empty action={<Link className="btn" href={`/new?title=${encodeURIComponent(q)}`}>Write this article</Link>}>No article matches “{q}”{subject ? ` in ${subject.name}` : ""}. Try fewer or different words.</Empty>}
    </>}
  </>;
}
