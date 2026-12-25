import { listArticles, listCategories } from "@/data/articles";
import { configured } from "@/data/client";
import { absoluteUrl, articlePath, rawPath, site } from "@/lib/site";
import { type ArticleCard, verificationLabels } from "@/lib/types";

export const dynamic = "force-static";
export async function GET() {
  const none = { items: [] as ArticleCard[], total: 0 };
  const [categories, featured, recent] = configured ? await Promise.all([listCategories(), listArticles({ featured: true, limit: 20 }), listArticles({ limit: 100 })]) : [[], none, none];
  const line = (a: ArticleCard) => `- [${a.title}](${absoluteUrl(rawPath(a.slug, "md"))}): ${a.summary.replace(/\s+/g, " ")} (${verificationLabels[a.verification]})`;
  const section = (title: string, rows: string[]) => (rows.length ? `## ${title}\n\n${rows.join("\n")}\n` : "");
  return new Response([
    `# ${site.name}\n`, `> ${site.description}\n`,
    `Content is licensed ${site.license.short}. Cite the permalink of the revision you used. Only articles marked "Verified" have been checked by a moderator against their sources.\n`,
    section("Access", [
      `- [Guide for AI agents](${absoluteUrl("/docs/ai-agents")}): how to retrieve and cite articles`,
      `- One article: ${absoluteUrl(articlePath("SLUG"))} is also at ${absoluteUrl(rawPath("SLUG", "md"))} and ${absoluteUrl(rawPath("SLUG", "json"))}`,
      `- [Every article, one JSON record per line](${absoluteUrl("/datasets/articles.jsonl")})`,
      `- [Passages for retrieval](${absoluteUrl("/datasets/passages.jsonl")})`,
      `- [Index of articles as CSV](${absoluteUrl("/datasets/metadata.csv")})`]),
    section("Featured articles", featured.items.map(line)),
    section("Recently updated", recent.items.map(line)),
    section("Subjects", categories.filter((c) => c.articleCount).map((c) => `- [${c.name}](${absoluteUrl(`/categories/${c.slug}`)}): ${c.description}`)),
  ].filter(Boolean).join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
