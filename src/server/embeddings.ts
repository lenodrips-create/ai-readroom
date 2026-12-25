import "server-only";
import { splitPassages } from "@/lib/markdown";
import { asSystem } from "./db";

const endpoint = process.env.EMBEDDINGS_URL;
const secret = process.env.EMBEDDINGS_SECRET;
export const semanticEnabled = Boolean(endpoint && secret);

/** Calls supabase/functions/embed, which runs gte-small and returns 384-number vectors. */
export async function embed(input: string[]): Promise<number[][]> {
  if (!endpoint || !secret) throw new Error("Embeddings are not configured.");
  const res = await fetch(endpoint, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(20_000),
    headers: { "content-type": "application/json", "x-embed-secret": secret }, body: JSON.stringify({ input }),
  });
  if (!res.ok) throw new Error(`Embedding service returned ${res.status}`);
  const { embeddings } = (await res.json()) as { embeddings: number[][] };
  if (embeddings?.length !== input.length || embeddings.some((e) => e.length !== 384)) throw new Error("Embedding service returned an unexpected shape");
  return embeddings;
}
export const vectorLiteral = (v: number[]) => `[${v.join(",")}]`;

/** Rebuilds one article's passages. Skips the write if a newer revision was published meanwhile. */
export async function indexArticle(articleId: string) {
  if (!semanticEnabled) return false;
  const [a] = await asSystem((tx) => tx<{ title: string; summary: string; content: string; revisionId: number }[]>`
    select title, summary, content, current_revision_id as "revisionId" from public.articles where id = ${articleId} and status = 'published'`);
  if (!a) return false;
  const passages = [{ index: 0, heading: "", content: a.summary }, ...splitPassages(a.content).map((p) => ({ ...p, index: p.index + 1 }))];
  const vectors: number[][] = [];
  for (let i = 0; i < passages.length; i += 8) {
    vectors.push(...await embed(passages.slice(i, i + 8).map((p) => [a.title, p.heading, p.content].filter(Boolean).join("\n"))));
  }
  return asSystem(async (tx) => {
    const [now] = await tx`select 1 from public.articles where id = ${articleId} and current_revision_id = ${a.revisionId} for update`;
    if (!now) return false;
    await tx`delete from public.article_chunks where article_id = ${articleId}`;
    for (const [i, p] of passages.entries()) {
      await tx`insert into public.article_chunks (article_id, chunk_index, revision_id, heading, content, embedding)
        values (${articleId}, ${p.index}, ${a.revisionId}, ${p.heading}, ${p.content}, ${vectorLiteral(vectors[i])}::extensions.vector)`;
    }
    return true;
  });
}
const outdated = `a.status = 'published' and not exists (select 1 from public.article_chunks ch where ch.article_id = a.id and ch.revision_id = a.current_revision_id)`;
export const countUnindexed = () => asSystem(async (tx) =>
  (await tx<{ n: number }[]>`select count(*)::int as n from public.articles a where ${tx.unsafe(outdated)}`)[0].n);
export async function indexOutdated(limit = 20) {
  const rows = await asSystem((tx) => tx<{ id: string }[]>`select a.id from public.articles a where ${tx.unsafe(outdated)} order by a.updated_at limit ${limit}`);
  let done = 0;
  for (const r of rows) if (await indexArticle(r.id)) done++;
  return done;
}
