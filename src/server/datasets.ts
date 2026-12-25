import "server-only";
import { articleJson, citation, csvCell, metadata, passagesOf } from "@/lib/export";
import type { Article } from "@/lib/types";
import { allArticles } from "./articles";

interface Dataset { type: string; label: string; description: string; header?: string; rows(a: Article): string[] }
const jsonl = "application/x-ndjson; charset=utf-8";
const columns = ["slug", "title", "category", "tags", "verification", "verified_at", "revision", "word_count", "source_count", "rating_average", "rating_count", "published_at", "updated_at", "url"];

export const datasets: Record<string, Dataset> = {
  "articles.jsonl": { type: jsonl, label: "Articles", description: "One article per line, with full Markdown, metadata, sources and citation.",
    rows: (a) => [JSON.stringify(articleJson(a))] },
  "passages.jsonl": { type: jsonl, label: "Passages", description: "Articles split at headings into short passages, ready to embed for retrieval.",
    rows: (a) => { const m = metadata(a); return passagesOf(a).map((p) => JSON.stringify({ id: `${a.slug}#${p.index}`, slug: a.slug, title: a.title, heading: p.heading || null,
      text: p.content.replace(/\[@(\d+)\]/g, "[$1]"), revision: a.revisionNumber, verification: a.verification, url: m.links.permalink, citation: citation(a).text })); } },
  "metadata.csv": { type: "text/csv; charset=utf-8", label: "Metadata", description: "One row per article, without the text. Opens in a spreadsheet.", header: columns.join(","),
    rows: (a) => { const m = metadata(a); return [[m.slug, m.title, m.category, m.tags.join(" "), m.verification.status, m.verification.verified_at, m.revision, m.word_count, m.source_count, m.rating.average, m.rating.count, m.published_at, m.updated_at, m.links.html].map(csvCell).join(",")]; } },
};

export function datasetStream(d: Dataset) {
  const encoder = new TextEncoder();
  const source = allArticles();
  let started = false;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        if (!started) { started = true; if (d.header) { controller.enqueue(encoder.encode(`${d.header}\n`)); return; } }
        for (;;) {
          const { value, done } = await source.next();
          if (done) return controller.close();
          const rows = d.rows(value);
          if (rows.length) return controller.enqueue(encoder.encode(`${rows.join("\n")}\n`));
        }
      } catch (e) { console.error("[readroom] dataset export failed", e); controller.error(e); }
    },
    async cancel() { await source.return(undefined); },
  });
}
