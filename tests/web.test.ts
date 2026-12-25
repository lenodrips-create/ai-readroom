import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { as, type Actor, createTestDb } from "./db";

// The read functions the browser calls, run as each kind of visitor.
let db: PGlite;
const ids: Record<string, string> = {};
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- results are free-form JSON
const call = async (actor: Actor, sql: string, params: unknown[] = []): Promise<any> => (await as<{ v: unknown }>(db, actor, `select ${sql} as v`, params))[0].v;
const save = (actor: Actor, slug: string, title: string) => as(db, actor, "select * from public.save_article(null, null, $1, $2, 'A summary of this plant article.', $3, 1, array['plants'], $4, '')",
  [slug, title, "Chlorophyll absorbs light. ".repeat(8), JSON.stringify([{ title: "Leaf study", url: "https://example.org/leaf" }])]);

beforeAll(async () => {
  db = await createTestDb();
  for (const name of ["root", "member", "other"]) ids[name] = (await db.query<{ id: string }>("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", [`${name}@example.org`, JSON.stringify({ username: name })])).rows[0].id;
  await db.exec("update public.profiles set role = 'admin' where username = 'root'");
  await save(ids.root, "photosynthesis", "Photosynthesis"); await save(ids.root, "leaf", "Leaf"); await save(ids.member, "secret-draft", "Unreviewed leaf");
}, 60_000);

describe("public reads", () => {
  it("lists, filters, sorts and counts", async () => {
    const page = await call(null, "public.web_articles(p_sort => 'title', p_limit => 1)");
    expect([page.total, page.items.length, page.items[0].slug, page.items[0].tags, page.items[0].sourceCount]).toEqual([2, 1, "leaf", ["plants"], 1]);
    expect((await call(null, "public.web_articles(p_tag => 'none')")).items).toEqual([]);
    expect((await call(null, "public.web_articles(p_category => 'artificial-intelligence', p_verification => 'unverified', p_letter => 'l')")).total).toBe(1);
    expect((await call(null, "public.web_articles(p_offset => 50)"))).toEqual({ total: 2, items: [] });
  });
  it("reads an article with its sources and neighbours", async () => {
    const a = await call(null, "public.web_article('leaf')");
    expect(a.sources).toEqual([{ title: "Leaf study", url: "https://example.org/leaf" }]);
    expect(a.related).toEqual([{ slug: "photosynthesis", title: "Photosynthesis" }]);
    expect((await call(null, "public.web_revision(p_slug => 'leaf', p_number => 1)")).sources).toHaveLength(1);
    expect((await call(null, "public.web_revisions(p_slug => 'leaf')")).total).toBe(1);
    expect(await call(null, "public.web_totals()")).toEqual({ articles: 2, verified: 0, revisions: 2 });
    expect((await call(null, "public.web_profiles(p_active_only => true)")).items.map((p: { edits: number }) => p.edits)).toEqual([2]);
  });
  it("searches and suggests", async () => {
    const r = await call(null, "public.web_search('how does photosynthesis work')");
    expect([r.total, r.items[0].slug]).toEqual([1, "photosynthesis"]);
    expect((await call(null, "public.web_suggest('phot')"))[0].slug).toBe("photosynthesis");
    expect(await call(null, "public.web_search('zzzz')")).toEqual({ total: 0, items: [] });
  });
});

describe("private reads", () => {
  it("shows an unreviewed article only to its author and staff", async () => {
    expect(await call(null, "public.web_article('secret-draft')")).toBeNull();
    expect(await call(ids.other, "public.web_article('secret-draft')")).toBeNull();
    expect((await call(ids.member, "public.web_article('secret-draft')")).title).toBe("Unreviewed leaf");
    expect((await call(ids.root, "public.web_revisions(p_status => 'pending')")).total).toBe(1);
    for (const who of [null, ids.other]) expect((await call(who, "public.web_revisions()")).items.map((r: { articleSlug: string }) => r.articleSlug)).not.toContain("secret-draft");
    expect([(await call(ids.member, "public.web_drafts()")).length, (await call(ids.other, "public.web_drafts()")).length]).toEqual([1, 0]);
  });
  it("keeps staff data from everyone else", async () => {
    await as(db, ids.member, "select public.submit_report((select id from public.articles where slug = 'leaf'), 'other', '', 'Something is wrong here.', '')");
    await as(db, ids.root, "select public.set_article_flag((select id from public.articles where slug = 'leaf'), 'featured', true)");
    expect((await call(ids.root, "public.web_audit_log()")).total).toBeGreaterThan(0);
    expect(await call(ids.other, "public.web_audit_log()")).toEqual({ total: 0, items: [] });
    expect([(await call(ids.root, "public.web_reports('open')")).total, (await call(ids.member, "public.web_reports('mine')")).total, (await call(ids.other, "public.web_reports('open')")).total]).toEqual([1, 1, 0]);
    expect((await call(ids.other, "public.web_admin_counts()")).pendingRevisions).toBe(0);
    for (const fn of ["web_audit_log()", "web_admin_counts()", "web_reports('open')", "web_drafts()", "web_admin_articles()"]) await expect(call(null, `public.${fn}`)).rejects.toThrow(/permission denied/);
  });
  it("knows who is signed in", async () => {
    expect(await call(null, "public.web_profile()")).toBeNull();
    expect((await call(ids.member, "public.web_profile()")).username).toBe("member");
  });
});

it("limits how often one member can write", async () => {
  const rate = () => as(db, ids.other, "select public.rate_article((select id from public.articles where slug = 'leaf'), 3)");
  for (let i = 0; i < 60; i++) await rate();
  await expect(rate()).rejects.toThrow("rate_limited");
  await as(db, ids.member, "select public.rate_article((select id from public.articles where slug = 'leaf'), 4)");
});
