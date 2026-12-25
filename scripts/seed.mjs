// Loads content/articles/*.md as published articles. Articles that already exist are left alone,
// so this is safe to run again. Starter articles have no author and are marked unverified.
// Usage: DATABASE_URL=... node scripts/seed.mjs
import { readdirSync, readFileSync } from "node:fs";
import matter from "gray-matter";
import postgres from "postgres";

if (!process.env.DATABASE_URL) { console.error("Set DATABASE_URL first."); process.exit(1); }
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, fetch_types: false });
const slugify = (t) => t.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
let added = 0;
try {
  for (const file of readdirSync("content/articles").filter((f) => f.endsWith(".md")).sort()) {
    const { data, content } = matter(readFileSync(`content/articles/${file}`, "utf8"));
    const body = content.trim();
    await sql.begin(async (tx) => {
      const [category] = await tx`select id from public.categories where slug = ${data.category}`;
      if (!category) throw new Error(`${file}: unknown category ${data.category}`);
      await tx`select public.validate_sources(${tx.json(data.sources)})`;
      const [a] = await tx`insert into public.articles (slug, title, summary, content, category_id)
        values (${slugify(data.title)}, ${data.title}, ${data.summary}, ${body}, ${category.id}) on conflict (slug) do nothing returning id`;
      if (!a) return;
      const [r] = await tx`insert into public.article_revisions (article_id, revision_number, title, summary, content, category_id, tags, sources, edit_summary, status)
        values (${a.id}, 1, ${data.title}, ${data.summary}, ${body}, ${category.id}, ${data.tags}::text[], ${tx.json(data.sources)}, 'Starter article', 'approved') returning id`;
      await tx`select public.apply_revision(${r.id})`;
      if (data.featured) await tx`update public.articles set featured_at = now() where id = ${a.id}`;
      added++;
    });
  }
  console.log(`Added ${added} starter ${added === 1 ? "article" : "articles"}.`);
} finally { await sql.end(); }
