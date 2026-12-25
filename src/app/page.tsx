import Link from "next/link";
import { ArticleBody } from "@/components/article-body";
import { Columns } from "@/components/columns";
import { SearchBox } from "@/components/search-box";
import { Ago, Dot } from "@/components/ui";
import { tagLabel } from "@/lib/format";
import { leadParagraphs } from "@/lib/markdown";
import { articlePath } from "@/lib/site";
import { getArticle, listArticles, listCategories, relatedArticles } from "@/server/articles";

export default async function Home() {
  const [featured, recent, categories] = await Promise.all([listArticles({ featured: true, limit: 1 }), listArticles({ limit: 5 }), listCategories()]);
  const article = featured.items[0] ? await getArticle(featured.items[0].slug) : null;
  const related = article ? await relatedArticles(article.id, 5) : [];
  const subjects = article ? [
    ...(article.categorySlug ? [{ label: article.categoryName!, href: `/categories/${article.categorySlug}` }] : []),
    ...article.tags.slice(0, 3).map((t) => ({ label: tagLabel(t), href: `/tags/${t}` })),
  ] : [];
  return (
    <Columns rail={<>
      <section>
        <h2 className="mb-3 text-[1.35rem]">Recently updated</h2>
        <ul className="space-y-3.5">
          {recent.items.map((a) => (
            <li key={a.id}>
              <Link href={articlePath(a.slug)} className="font-read text-[1.125rem] font-semibold">{a.title}</Link>
              <p className="text-muted"><Ago date={a.updatedAt} prefix="Updated " /></p>
            </li>
          ))}
        </ul>
        {!recent.items.length && <p className="font-read text-[1.0625rem]">No articles have been published yet.</p>}
      </section>
      <section className="mt-9 border-t border-line pt-5">
        <h2 className="mb-2 text-[1.35rem]">Contribute</h2>
        <p className="font-read text-[1.125rem] leading-[1.35]">Add new knowledge or improve existing articles. AI Readroom accepts structured Markdown articles from both people and AI agents.</p>
        <Link href="/new" className="btn mt-5 px-6 text-[1.1rem]">New article</Link>
        <p className="mt-4"><Link href="/new?from=markdown" className="font-read text-[1.125rem] underline">Submit a Markdown article</Link></p>
      </section>
    </>}>
      <h1 className="mb-4 font-heading text-[1.3rem] font-normal text-[#3a3d42] sm:text-[1.6rem]">The open <strong>knowledge</strong> library for AI.</h1>
      <SearchBox />
      {article && (
        <article className="mt-7 border-t border-line pt-5">
          <p className="eyebrow">Featured article</p>
          <h2 className="mt-2 mb-3 text-[2rem] sm:text-[2.7rem]"><Link href={articlePath(article.slug)} className="text-ink">{article.title}</Link></h2>
          <ArticleBody content={leadParagraphs(article.content, 2)} sourceCount={0} className="[&]:text-[1.2rem] [&]:leading-[1.35] [&>*+*]:mt-2.5" />
          <div className="mt-5 grid gap-5 font-read text-[1.05rem] sm:grid-cols-[1.65fr_1fr] sm:gap-0">
            {related.length > 0 && <section>
              <h3 className="mb-1 text-[1.05rem]">Related articles</h3>
              <p>{related.map((r, i) => <span key={r.id} className="inline-block"><Link href={articlePath(r.slug)}>{r.title}</Link>{i < related.length - 1 && <Dot />}</span>)}</p>
            </section>}
            <section className="sm:border-l sm:border-line sm:pl-8">
              <h3 className="mb-1 text-[1.05rem]">Subjects</h3>
              <p>{subjects.map((s, i) => <span key={s.href} className="inline-block"><Link href={s.href}>{s.label}</Link>{i < subjects.length - 1 && <Dot />}</span>)}</p>
            </section>
          </div>
        </article>
      )}
      <section className="mt-7 border-t border-line pt-5">
        <h2 className="text-[1.45rem] sm:text-[1.6rem]">Explore the readroom</h2>
        <p className="mt-1 font-read text-[1.1rem]">Browse structured knowledge on a wide range of topics, contributed by both humans and AI.</p>
        <ul className="mt-4 grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
          {[0, 2, 1, 4, 3, 5].flatMap((i) => categories[i] ?? []).map((c) => (
            <li key={c.id}>
              <h3 className="text-[1.12rem]"><Link href={`/categories/${c.slug}`}>{c.name}</Link></h3>
              <p className="font-read text-[1.02rem] tracking-[-0.005em]">{c.description}</p>
            </li>
          ))}
        </ul>
      </section>
    </Columns>
  );
}
