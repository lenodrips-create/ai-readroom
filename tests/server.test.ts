import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createTestDb } from "./db";

// Runs the app's own query modules over a real connection, exactly as in production.
let db: PGlite; let server: PGLiteSocketServer;
let author = "";
const port = 55432;

beforeAll(async () => {
  db = await createTestDb();
  author = (await db.query<{ id: string }>("insert into auth.users (email, raw_user_meta_data) values ('e@example.org', '{\"username\":\"ed\"}') returning id")).rows[0].id;
  await db.exec("update public.profiles set role = 'admin'");
  server = new PGLiteSocketServer({ db, host: "127.0.0.1", port, maxConnections: 20 });
  await server.start();
  vi.stubEnv("DATABASE_URL", `postgres://postgres:postgres@127.0.0.1:${port}/postgres`);
  vi.stubEnv("DB_POOL_MAX", "4");
  const { asUser } = await import("@/server/db");
  const text = "## Pigments\n\nChlorophyll absorbs light.[@1] " + "More text about leaves. ".repeat(8);
  const sources = [{ title: "Leaf study", url: "https://example.org/leaf" }];
  for (const [slug, title] of [["photosynthesis", "Photosynthesis"], ["leaf", "Leaf"]]) {
    await asUser(author, (tx) => tx`select * from public.save_article(null, null, ${slug}, ${title}, 'A summary of this plant article.', ${text}, 1, ${["plants"]}::text[], ${tx.json(sources)}, '')`);
  }
}, 60_000);
afterAll(async () => { await server.stop(); await db.close(); });

describe("article queries", () => {
  it("lists, filters and counts", async () => {
    const { listArticles } = await import("@/server/articles");
    const all = await listArticles({ limit: 1, sort: "title" });
    expect([all.total, all.items.map((a) => a.slug), all.items[0].tags, all.items[0].sourceCount]).toEqual([2, ["leaf"], ["plants"], 1]);
    expect((await listArticles({ tag: "none" })).total).toBe(0);
    expect((await listArticles({ category: "artificial-intelligence", tag: "plants", verification: "unverified", updatedSince: "2020-01-01" })).total).toBe(2);
  });
  it("reads an article, its history and its neighbours", async () => {
    const m = await import("@/server/articles");
    const a = (await m.getArticle("leaf"))!;
    expect(a.sources).toEqual([{ title: "Leaf study", url: "https://example.org/leaf" }]);
    expect(typeof a.revisionId).toBe("number");
    expect((await m.relatedArticles(a.id)).map((r) => r.slug)).toEqual(["photosynthesis"]);
    expect((await m.listRevisions(null, { slug: "leaf", status: "approved" })).total).toBe(1);
    expect((await m.getRevision(null, { slug: "leaf", number: 1 }))?.sources).toHaveLength(1);
    expect((await m.listProfiles({ activeOnly: true, limit: 10, offset: 0 })).items[0].edits).toBe(2);
    expect(await m.getTotals()).toEqual({ articles: 2, verified: 0, revisions: 2, contributors: 1 });
    const seen: string[] = [];
    for await (const x of m.allArticles(1)) seen.push(x.slug);
    expect(seen.sort()).toEqual(["leaf", "photosynthesis"]);
  });
});

describe("search", () => {
  it("falls back to keywords and says so", async () => {
    const { search, suggest } = await import("@/server/search");
    const r = await search("photosynthesis", { mode: "hybrid", limit: 5, offset: 0 });
    expect([r.mode, r.hits[0].slug]).toEqual(["keyword", "photosynthesis"]);
    await expect(search("x", { mode: "semantic", limit: 5, offset: 0 })).rejects.toThrow();
    expect((await suggest("phot"))[0].slug).toBe("photosynthesis");
  });
});

it("recovers after a database error", async () => {
  const { asUser } = await import("@/server/db");
  await expect(asUser(null, (tx) => tx`select public.rate_article(${"00000000-0000-0000-0000-000000000000"}, 3)`)).rejects.toThrow();
  await expect(asUser(author, (tx) => tx`select public.rate_article(${"00000000-0000-0000-0000-000000000000"}, 3)`)).rejects.toThrow("not_found");
  expect(await asUser(null, (tx) => tx`select 1 as one`)).toHaveLength(1);
});
