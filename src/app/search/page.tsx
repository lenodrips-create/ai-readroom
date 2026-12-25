import type { Metadata } from "next";
import Link from "next/link";
import { SearchBox } from "@/components/search-box";
import { ArticleList, Empty, PageTitle, pageNumber, Pagination } from "@/components/ui";
import { plural } from "@/lib/format";
import { listCategories } from "@/server/articles";
import { AppError, toMessage } from "@/server/errors";
import { enforceLimit } from "@/server/rate-limit";
import { search } from "@/server/search";

export const metadata: Metadata = { title: "Search", robots: { index: false } };
const size = 20;
/** Search results mark matches with ⟦ ⟧, which are turned into elements here so no HTML is ever injected. */
const highlight = (text: string) => text.split(/(⟦[^⟧]*⟧)/).map((part, i) => part.startsWith("⟦") ? <mark key={i} className="bg-transparent font-semibold text-ink">{part.slice(1, -1)}</mark> : part.replace(/[⟦⟧]/g, ""));

export default async function Search({ searchParams }: PageProps<"/search">) {
  const p = await searchParams;
  const q = (typeof p.q === "string" ? p.q : "").trim().slice(0, 300);
  const categories = await listCategories();
  const subject = categories.find((c) => c.slug === p.subject);
  const page = Math.min(50, pageNumber(p.page));
  let result = null; let error = "";
  if (q) try {
    await enforceLimit("search-page", null, 60, 60);
    result = await search(q, { mode: "hybrid", category: subject?.slug, limit: size, offset: (page - 1) * size });
  } catch (e) { if (!(e instanceof AppError)) throw e; error = toMessage(e); }
  const link = (s?: string, n?: number) => `/search?${new URLSearchParams({ q, ...(s ? { subject: s } : {}), ...(n ? { page: String(n) } : {}) })}`;
  return <>
    <PageTitle>{q ? <>Results for “{q}”</> : "Search"}</PageTitle>
    <SearchBox key={q} defaultValue={q} hidden={subject ? { subject: subject.slug } : {}} />
    {error && <p role="alert" className="notice mt-6">{error}</p>}
    {result && <>
      <nav aria-label="Filter by subject" className="mt-4 mb-6 flex flex-wrap gap-x-5 gap-y-1.5">
        {[undefined, ...categories].map((c) => <Link key={c?.slug ?? "all"} href={link(c?.slug)} aria-current={c?.slug === subject?.slug ? "page" : undefined} className={c?.slug === subject?.slug ? "font-semibold text-ink" : ""}>{c?.name ?? "All subjects"}</Link>)}
      </nav>
      {result.hits.length ? <>
        <p className="mb-4 text-muted">{plural(result.total, "article")} found{result.mode === "keyword" ? " by keyword" : " by keyword and meaning"}.</p>
        <ArticleList items={result.hits} excerpts={Object.fromEntries(result.hits.map((h) => [h.id, highlight(h.excerpt)]))} />
        <Pagination total={Math.min(result.total, 1000)} page={page} size={size} href={(n) => link(subject?.slug, n)} />
      </> : <Empty action={<Link className="btn" href={`/new?title=${encodeURIComponent(q)}`}>Write this article</Link>}>No article matches “{q}”{subject ? ` in ${subject.name}` : ""}. Try fewer or different words.</Empty>}
    </>}
  </>;
}
