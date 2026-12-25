import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { as, createTestDb } from "./db";

let db: PGlite;
const id: Record<string, string> = {};
const body = "Enough article text to pass the minimum length rule for published articles. ".repeat(3);
const src = [{ title: "A source", url: "https://example.org/a" }];

type Saved = { article_id: string; article_slug: string; revision_id: number; result: string };
async function save(actor: string | null, o: Partial<{ article: string; base: number; slug: string; title: string; content: string; tags: string[]; sources: unknown; draft: boolean }> = {}) {
  const [row] = await as<Saved>(db, actor,
    "select * from public.save_article($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11)",
    [o.article ?? null, o.base ?? null, o.slug ?? "x", o.title ?? "Test article", "A summary that is long enough.", o.content ?? body, 1, o.tags ?? [], JSON.stringify(o.sources ?? src), "edit", o.draft ?? false]);
  return row;
}

beforeAll(async () => {
  db = await createTestDb();
  for (const name of ["contrib", "other", "editor", "moderator", "admin", "banned"]) {
    const r = await db.query<{ id: string }>("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", [`${name}@example.org`, { username: name }]);
    id[name] = r.rows[0].id;
  }
  await db.exec("update public.profiles set role = username::public.user_role where username in ('editor','moderator','admin')");
  await db.exec("update public.profiles set suspended_at = now() where username = 'banned'");
}, 60_000);

describe("accounts", () => {
  it("never derives a username from an email and handles collisions", async () => {
    const r = await db.query<{ id: string }>("insert into auth.users (email, raw_user_meta_data) values ('secret.name@example.org', '{\"username\":\"contrib\"}') returning id");
    const p = await db.query<{ username: string }>("select username from public.profiles where id = $1", [r.rows[0].id]);
    expect(p.rows[0].username).toMatch(/^reader-/);
  });
  it("stops people changing their own role", async () => {
    await expect(as(db, id.contrib, "update public.profiles set role = 'admin'")).rejects.toThrow(/permission denied/);
    await expect(as(db, id.contrib, "select public.set_user_access($1,'admin',false)", [id.contrib])).rejects.toThrow("forbidden");
    await expect(as(db, id.admin, "select public.set_user_access($1,'contributor',false)", [id.admin])).rejects.toThrow("cannot_change_self");
  });
});

describe("publishing", () => {
  it("requires an active account", async () => {
    await expect(save(null)).rejects.toThrow(/permission denied/);
    await expect(save(id.banned)).rejects.toThrow("account_suspended");
  });
  it("queues a contributor's article, hides it from others, and publishes on approval", async () => {
    const s = await save(id.contrib, { slug: "queued", tags: ["alpha"] });
    expect(s.result).toBe("pending");
    expect(await as(db, null, "select 1 from public.articles where slug='queued'")).toHaveLength(0);
    expect(await as(db, id.other, "select 1 from public.articles where slug='queued'")).toHaveLength(0);
    expect(await as(db, id.contrib, "select 1 from public.articles where slug='queued'")).toHaveLength(1);
    await expect(as(db, id.contrib, "select public.review_revision($1,true,'')", [s.revision_id])).rejects.toThrow("forbidden");
    await as(db, id.moderator, "select public.review_revision($1,true,'ok')", [s.revision_id]);
    expect(await as(db, null, "select 1 from public.articles where slug='queued' and status='published'")).toHaveLength(1);
    expect(await as(db, null, "select 1 from public.article_sources")).not.toHaveLength(0);
    await expect(as(db, id.moderator, "select public.review_revision($1,true,'')", [s.revision_id])).rejects.toThrow("already_reviewed");
  });
  it("lets editors publish directly and rejects stale edits", async () => {
    const s = await save(id.editor, { slug: "direct" });
    expect(s.result).toBe("approved");
    await save(id.editor, { article: s.article_id, base: s.revision_id, title: "Second" });
    await expect(save(id.editor, { article: s.article_id, base: s.revision_id, title: "Third" })).rejects.toThrow("edit_conflict");
  });
  it("refuses to approve a proposal written against an older version", async () => {
    const s = await save(id.editor, { slug: "stale" });
    const p = await save(id.contrib, { article: s.article_id, base: s.revision_id, title: "Proposal" });
    await save(id.editor, { article: s.article_id, base: s.revision_id, title: "Newer" });
    await expect(as(db, id.moderator, "select public.review_revision($1,true,'')", [p.revision_id])).rejects.toThrow("edit_conflict");
    expect(await as(db, null, "select 1 from public.article_revisions where id=$1", [p.revision_id])).toHaveLength(0);
  });
  it("enforces protection, unique addresses, and safe sources", async () => {
    const s = await save(id.editor, { slug: "locked" });
    await as(db, id.moderator, "select public.set_article_flag($1,'protected',true)", [s.article_id]);
    await expect(save(id.editor, { article: s.article_id, base: s.revision_id })).rejects.toThrow("article_protected");
    await expect(save(id.editor, { slug: "locked" })).rejects.toThrow("slug_taken");
    await expect(save(id.editor, { slug: "bad", sources: [{ title: "x", url: "javascript:alert(1)" }] })).rejects.toThrow("invalid_sources");
  });
  it("does not let someone take over another person's draft", async () => {
    const s = await save(id.contrib, { slug: "mine", draft: true });
    await expect(save(id.other, { article: s.article_id })).rejects.toThrow("not_found");
    await expect(as(db, id.moderator, "select public.set_article_flag($1,'archived',false)", [s.article_id])).rejects.toThrow("not_published");
  });
  it("restores an old revision as a new one", async () => {
    const s = await save(id.editor, { slug: "restore", title: "Original" });
    await save(id.editor, { article: s.article_id, base: s.revision_id, title: "Changed" });
    await as(db, id.moderator, "select public.restore_revision($1)", [s.revision_id]);
    const [a] = await as<{ title: string; n: number }>(db, null, "select title, (select count(*)::int from public.article_revisions r where r.article_id=a.id) n from public.articles a where slug='restore'");
    expect(a).toEqual({ title: "Original", n: 3 });
  });
});

describe("AI agent submissions", () => {
  it("always need review, even from an administrator", async () => {
    const [r] = await as<{ result: string }>(db, id.admin, "select result from public.save_article(null,null,'agent','Agent article','A summary that is long enough.',$1,1,'{}',$2::jsonb,'',false,true)", [body, JSON.stringify(src)]);
    expect(r.result).toBe("pending");
  });
  it("keep token hashes hidden, private and limited", async () => {
    for (let i = 0; i < 5; i++) await as(db, id.other, "select public.create_api_token('t',$1)", [`hash${i}`]);
    await expect(as(db, id.other, "select public.create_api_token('t','hash6')")).rejects.toThrow("too_many_tokens");
    await expect(as(db, id.other, "select token_hash from public.api_tokens")).rejects.toThrow(/permission denied/);
    expect(await as(db, id.contrib, "select id from public.api_tokens")).toHaveLength(0);
    const [t] = await as<{ id: number }>(db, id.other, "select id from public.api_tokens limit 1");
    await expect(as(db, id.contrib, "select public.revoke_api_token($1)", [t.id])).rejects.toThrow("not_found");
    await as(db, id.other, "select public.revoke_api_token($1)", [t.id]);
  });
});

describe("verification", () => {
  it("needs a source, and lapses when the text changes", async () => {
    const bare = await save(id.editor, { slug: "bare", sources: [] });
    const set = (a: string, r: number) => as(db, id.moderator, "select public.set_verification($1,$2,'verified','checked')", [a, r]);
    await expect(set(bare.article_id, bare.revision_id)).rejects.toThrow("sources_required");
    const s = await save(id.editor, { slug: "checked" });
    await set(s.article_id, s.revision_id);
    const state = async () => (await as<{ verification: string }>(db, null, "select verification from public.articles where slug='checked'"))[0].verification;
    expect(await state()).toBe("verified");
    await save(id.editor, { article: s.article_id, base: s.revision_id });
    expect(await state()).toBe("needs_review");
  });
});

describe("ratings and reports", () => {
  it("keeps one rating per person and hides who rated", async () => {
    const s = await save(id.editor, { slug: "rated" });
    for (const [u, n] of [["contrib", 2], ["contrib", 4], ["other", 5]] as const) await as(db, id[u], "select public.rate_article($1,$2)", [s.article_id, n]);
    expect(await as(db, null, "select average, count from public.article_rating_totals where article_id=$1", [s.article_id])).toEqual([{ average: 4.5, count: 2 }]);
    expect(await as(db, null, "select * from public.article_ratings")).toHaveLength(0);
    await expect(as(db, id.other, "select public.rate_article($1,6)", [s.article_id])).rejects.toThrow("invalid_score");
  });
  it("keeps reports private and blocks duplicates", async () => {
    const [{ id: a }] = await as<{ id: string }>(db, null, "select id from public.articles where slug='rated'");
    const report = () => as<{ r: number }>(db, id.contrib, "select public.submit_report($1,'misinformation','','This claim is wrong.','') r", [a]);
    const [{ r }] = await report();
    await expect(report()).rejects.toThrow("already_reported");
    expect(await as(db, id.other, "select * from public.reports")).toHaveLength(0);
    expect(await as(db, id.moderator, "select * from public.reports")).toHaveLength(1);
    await expect(as(db, id.moderator, "select public.update_report($1,'resolved','')", [r])).rejects.toThrow("note_required");
    await as(db, id.moderator, "select public.update_report($1,'resolved','Corrected it.')", [r]);
    expect(await as(db, id.moderator, "select 1 from public.audit_log where action='report.resolved'")).toHaveLength(1);
    expect(await as(db, id.contrib, "select 1 from public.audit_log")).toHaveLength(0);
  });
});

describe("search", () => {
  const vec = (i: number) => `[${Array.from({ length: 384 }, (_, k) => (k === i ? 1 : 0)).join(",")}]`;
  it("finds by word and by misspelled title, not drafts", async () => {
    await save(id.editor, { slug: "photosynthesis", title: "Photosynthesis", content: body + " chlorophyll absorbs light" });
    const find = (q: string) => as<{ slug: string }>(db, null, "select a.slug from public.search_keyword($1) s join public.articles a on a.id=s.article_id", [q]);
    expect((await find("chlorophyll")).map((r) => r.slug)).toEqual(["photosynthesis"]);
    expect((await find("photosinthesis"))[0].slug).toBe("photosynthesis");
    expect(await find("%")).toHaveLength(0);
    // A question: no article has every word, so half of them is enough.
    expect((await find("how does chlorophyll absorb sunshine"))[0].slug).toBe("photosynthesis");
    expect(await find("chlorophyll zebra quantum lattice")).toHaveLength(0);
    expect(await find('"absorbs chlorophyll"')).toHaveLength(0);
  });
  it("ranks passages by vector distance and ignores passages from old revisions", async () => {
    const rows = (await db.query<{ id: string; rev: number; slug: string }>("select id, current_revision_id rev, slug from public.articles where slug in ('photosynthesis','rated','direct') order by slug")).rows;
    const put = (r: (typeof rows)[number], e: string, rev = r.rev) => db.query("insert into public.article_chunks values ($1,0,$2,'h','c',$3::extensions.vector)", [r.id, rev, e]);
    await put(rows[1], vec(0));
    await put(rows[2], vec(1));
    await put(rows[0], vec(0), rows[0].rev - 1);
    const hits = await as<{ slug: string; similarity: number }>(db, null, "select a.slug, s.similarity from public.search_semantic($1::extensions.vector) s join public.articles a on a.id=s.article_id", [vec(0)]);
    expect(hits).toEqual([{ slug: "photosynthesis", similarity: 1 }, { slug: "rated", similarity: 0 }]);
  });
  it("relates articles that share tags", async () => {
    const a = await save(id.editor, { slug: "rel-a", tags: ["zeta"] });
    await save(id.editor, { slug: "rel-b", tags: ["zeta"] });
    const [top] = await as<{ slug: string }>(db, null, "select a.slug from public.related_articles($1) r join public.articles a on a.id=r.article_id", [a.article_id]);
    expect(top.slug).toBe("rel-b");
  });
});

it("limits repeated requests, and only for the server role", async () => {
  const hit = async () => (await db.query<{ ok: boolean }>("select public.hit_rate_limit('k',2,3600) ok")).rows[0].ok;
  expect([await hit(), await hit(), await hit()]).toEqual([true, true, false]);
  await expect(as(db, id.contrib, "select public.hit_rate_limit('k',2,3600)")).rejects.toThrow(/permission denied/);
  await expect(as(db, id.contrib, "select public.apply_revision(1)")).rejects.toThrow(/permission denied/);
});
