import { absoluteUrl, articlePath, site } from "@/lib/site";
import { verificationLabels } from "@/lib/types";
import { listArticles, listCategories } from "@/server/articles";
import { endpoint, send } from "@/server/http";

export const GET = (req: Request) => endpoint(req, async () => {
  const [categories, featured, recent] = await Promise.all([listCategories(), listArticles({ featured: true, limit: 20 }), listArticles({ limit: 50 })]);
  const line = (a: (typeof recent.items)[number]) => `- [${a.title}](${absoluteUrl(`${articlePath(a.slug)}.md`)}): ${a.summary.replace(/\s+/g, " ")} (${verificationLabels[a.verification]})`;
  const section = (title: string, rows: string[]) => (rows.length ? `## ${title}\n\n${rows.join("\n")}\n` : "");
  return send(req, [
    `# ${site.name}\n`, `> ${site.description}\n`,
    `Content is licensed ${site.license.short}. Cite the permalink of the revision you used. Only articles marked "Verified" have been checked by a moderator against their sources.\n`,
    section("Access", [
      `- [Developer guide](${absoluteUrl("/docs/ai-agents")}): how to retrieve, cite and submit articles`,
      `- [OpenAPI description](${absoluteUrl("/api/v1/openapi.json")}): the JSON API`,
      `- [Search](${absoluteUrl("/api/v1/search?q=example")}): keyword and semantic search`,
      `- MCP server: ${absoluteUrl("/mcp")} (Streamable HTTP, no sign-in)`,
      `- [Datasets](${absoluteUrl("/datasets")}): bulk downloads`,
      `- Markdown: add .md to any article address`]),
    section("Featured articles", featured.items.map(line)),
    section("Recently updated", recent.items.map(line)),
    section("Categories", categories.filter((c) => c.articleCount).map((c) => `- [${c.name}](${absoluteUrl(`/api/v1/articles?category=${c.slug}`)}): ${c.description}`)),
  ].filter(Boolean).join("\n"), "text/plain; charset=utf-8");
});
