import { absoluteUrl, articlePath, site } from "./site";
import { splitPassages } from "./markdown";
import { type Article, type ArticleCard, type Source, verificationLabels } from "./types";

export function formatSource(s: Source) {
  const link = s.doi ? `https://doi.org/${s.doi}` : s.url;
  return [s.authors, s.published && `(${s.published})`, s.url || s.doi ? `[${s.title.replace(/[[\]]/g, "\\$&")}](<${link}>)` : s.title, s.publisher]
    .filter(Boolean).join(". ").replace(/\.\. /g, ". ") + ".";
}

export function citation(a: Pick<ArticleCard, "slug" | "title" | "revisionNumber" | "updatedAt">) {
  const url = absoluteUrl(`${articlePath(a.slug)}/revisions/${a.revisionNumber}`);
  const date = a.updatedAt.toISOString().slice(0, 10);
  return {
    text: `“${a.title}.” ${site.name}, revision ${a.revisionNumber}, ${date}. ${url}. ${site.license.short}.`,
    url,
    bibtex: `@misc{readroom-${a.slug},\n  title = {${a.title.replace(/[{}\\]/g, "")}},\n  howpublished = {${site.name}, revision ${a.revisionNumber}},\n  year = {${date.slice(0, 4)}},\n  url = {${url}}\n}`,
  };
}

/** The structured metadata every machine-readable format shares. */
export function metadata(a: ArticleCard) {
  return {
    id: a.id, slug: a.slug, title: a.title, summary: a.summary,
    category: a.categorySlug, tags: a.tags,
    verification: { status: a.verification, verified_at: a.verifiedAt?.toISOString() ?? null },
    rating: { average: a.ratingAverage, count: a.ratingCount },
    source_count: a.sourceCount, word_count: a.wordCount, revision: a.revisionNumber,
    published_at: a.publishedAt?.toISOString() ?? null, updated_at: a.updatedAt.toISOString(),
    license: site.license.short,
    links: {
      html: absoluteUrl(articlePath(a.slug)),
      markdown: absoluteUrl(`${articlePath(a.slug)}.md`),
      json: absoluteUrl(`/api/v1/articles/${a.slug}`),
      permalink: absoluteUrl(`${articlePath(a.slug)}/revisions/${a.revisionNumber}`),
    },
  };
}

export const articleJson = (a: Article) => ({
  ...metadata(a),
  verification: { ...metadata(a).verification, note: a.verificationNote || null, verified_by: a.verifiedBy },
  content: a.content,
  sources: a.sources.map((s, i) => ({ number: i + 1, ...s })),
  citation: citation(a).text,
});

// A JSON string is also a valid double-quoted YAML string.
const yaml = (v: unknown) => JSON.stringify(v);

export function articleMarkdown(a: Article) {
  const m = metadata(a);
  const front = [
    "---", `title: ${yaml(a.title)}`, `slug: ${a.slug}`, `url: ${yaml(m.links.html)}`, `permalink: ${yaml(m.links.permalink)}`,
    `summary: ${yaml(a.summary)}`, `category: ${yaml(a.categorySlug)}`, `tags: ${yaml(a.tags)}`,
    `verification: ${a.verification}`, `verified_at: ${yaml(m.verification.verified_at)}`, `revision: ${a.revisionNumber}`,
    `updated_at: ${yaml(m.updated_at)}`, `license: ${yaml(site.license.short)}`, "---",
  ].join("\n");
  const body = a.content.replace(/\[@(\d+)\]/g, "[$1]").trim();
  const refs = a.sources.length ? `\n\n## References\n\n${a.sources.map((s, i) => `${i + 1}. ${formatSource(s)}`).join("\n")}` : "";
  return `${front}\n\n# ${a.title}\n\n> Status: ${verificationLabels[a.verification]}. ${a.summary}\n\n${body}${refs}\n`;
}

export const passagesOf = (a: Pick<Article, "content">) => splitPassages(a.content);

export function csvCell(value: unknown) {
  let s = value == null ? "" : String(value);
  // Spreadsheets run cells that start with these characters as formulas.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Safe to place inside a <script> element. */
export const jsonForScript = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
